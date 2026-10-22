import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { PerformanceQueryDto } from './dto/performance-query.dto';
import { DateRange, resolveDateRange } from './staff-performance.util';

/** Đơn đã hủy không được tính công. */
const NON_COMMISSION_STATUS = 'CANCELLED';
const COMPLETED_STATUS = 'COMPLETED';

export interface StaffOrderItem {
  id: string;
  orderCode: string;
  amount: number;
  status: string;
  source: string;
  createdAt: string;
  /** Đơn có được tính công (không bị hủy) */
  countable: boolean;
}

export interface StaffCustomerItem {
  key: string;
  conversationId: string | null;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerAvatar: string | null;
  platform: string | null;
  firstAssignedAt: string | null;
  lastActivityAt: string | null;
  outboundCount: number;
  hasOrder: boolean;
  orderRevenue: number;
  orders: StaffOrderItem[];
}

export interface StaffPerformanceSummaryItem {
  staffId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  isActive: boolean;
  caredCustomers: number;
  orderedCustomers: number;
  orders: number;
  cancelledOrders: number;
  revenue: number;
  completedRevenue: number;
  conversionRate: number;
}

export interface StaffPerformanceSummary {
  range: { from: string; to: string };
  totals: {
    caredCustomers: number;
    orderedCustomers: number;
    orders: number;
    revenue: number;
    completedRevenue: number;
  };
  staff: StaffPerformanceSummaryItem[];
}

export interface StaffPerformanceDetail {
  range: { from: string; to: string };
  staff: { staffId: string; name: string; avatarUrl: string | null; role: string };
  summary: StaffPerformanceSummaryItem;
  customers: StaffCustomerItem[];
}

interface StaffInfo {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  isActive: boolean;
}

interface MutableCustomerEntry {
  key: string;
  conversationId: string | null;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerAvatar: string | null;
  platform: string | null;
  firstAssignedAt: Date | null;
  lastActivityAt: Date | null;
  outboundCount: number;
  orders: StaffOrderItem[];
}

interface Attribution {
  staffMap: Map<string, StaffInfo>;
  /** staffId → (key → entry) */
  entries: Map<string, Map<string, MutableCustomerEntry>>;
}

interface OrderRow {
  id: string;
  orderCode: string;
  conversationId: string | null;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  finalAmount: number;
  totalAmount: number;
  status: string;
  source: string;
  createdById: string | null;
  assignedStaffId: string | null;
  createdAt: Date;
}

interface ConversationRow {
  id: string;
  platform: string;
  title: string | null;
  avatarUrl: string | null;
  assignedUserId: string | null;
  customer: { id: string; name: string | null; phone: string | null; avatarUrl: string | null } | null;
}

/**
 * Theo dõi tiến độ & tính công nhân viên (chỉ chủ doanh nghiệp).
 *
 * Quy tắc quy kết "nhân viên chăm sóc khách":
 *  - Hội thoại được giao cho NV trong khoảng thời gian (AssignmentHistory.toUserId), hoặc
 *  - NV (người đang phụ trách hội thoại) có gửi tin nhắn outbound không phải AI trong khoảng thời gian.
 *
 * Quy tắc tính công đơn hàng (đơn tạo trong khoảng thời gian, không tính đơn đã hủy):
 *  1. Đơn do nhân viên (role staff) tự tạo → tính cho người tạo.
 *  2. Ngược lại → NV đang phụ trách hội thoại của đơn (đơn AI chốt / quản lý tạo hộ).
 *  3. Không có hội thoại → NV tiếp nhận xử lý đơn → người tạo.
 */
@Injectable()
export class StaffPerformanceService {
  private readonly logger = new Logger(StaffPerformanceService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getSummary(tenantId: string, query: PerformanceQueryDto): Promise<StaffPerformanceSummary> {
    const range = resolveDateRange(query.preset, query.startDate, query.endDate);
    const { staffMap, entries } = await this.loadAttribution(tenantId, range);

    const staff: StaffPerformanceSummaryItem[] = [];
    for (const info of staffMap.values()) {
      const staffEntries = entries.get(info.id);
      if (!info.isActive && !staffEntries) continue;
      staff.push(this.buildSummaryItem(info, staffEntries));
    }
    staff.sort((a, b) => b.completedRevenue - a.completedRevenue || b.revenue - a.revenue || b.caredCustomers - a.caredCustomers);

    const totals = staff.reduce(
      (acc, s) => ({
        caredCustomers: acc.caredCustomers + s.caredCustomers,
        orderedCustomers: acc.orderedCustomers + s.orderedCustomers,
        orders: acc.orders + s.orders,
        revenue: acc.revenue + s.revenue,
        completedRevenue: acc.completedRevenue + s.completedRevenue,
      }),
      { caredCustomers: 0, orderedCustomers: 0, orders: 0, revenue: 0, completedRevenue: 0 },
    );

    return { range: this.serializeRange(range), totals, staff };
  }

  async getStaffDetail(
    tenantId: string,
    staffId: string,
    query: PerformanceQueryDto,
  ): Promise<StaffPerformanceDetail> {
    const range = resolveDateRange(query.preset, query.startDate, query.endDate);
    const { staffMap, entries } = await this.loadAttribution(tenantId, range);

    const info = staffMap.get(staffId);
    if (!info) {
      throw new NotFoundException('Không tìm thấy nhân viên');
    }

    const staffEntries = entries.get(staffId);
    const customers = Array.from(staffEntries?.values() ?? [])
      .map((e) => this.toCustomerItem(e))
      .sort((a, b) => (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? ''));

    return {
      range: this.serializeRange(range),
      staff: { staffId: info.id, name: info.name, avatarUrl: info.avatarUrl, role: info.role },
      summary: this.buildSummaryItem(info, staffEntries),
      customers,
    };
  }

  // ───────────────────────── internals ─────────────────────────

  private serializeRange(range: DateRange): { from: string; to: string } {
    return { from: range.from.toISOString(), to: range.to.toISOString() };
  }

  private orderAmount(o: { finalAmount: number; totalAmount: number }): number {
    return o.finalAmount > 0 ? o.finalAmount : o.totalAmount;
  }

  private buildSummaryItem(
    info: StaffInfo,
    staffEntries?: Map<string, MutableCustomerEntry>,
  ): StaffPerformanceSummaryItem {
    let orderedCustomers = 0;
    let orders = 0;
    let cancelledOrders = 0;
    let revenue = 0;
    let completedRevenue = 0;
    const entryList = Array.from(staffEntries?.values() ?? []);

    for (const entry of entryList) {
      let hasCountable = false;
      for (const order of entry.orders) {
        if (!order.countable) {
          cancelledOrders += 1;
          continue;
        }
        hasCountable = true;
        orders += 1;
        revenue += order.amount;
        if (order.status === COMPLETED_STATUS) completedRevenue += order.amount;
      }
      if (hasCountable) orderedCustomers += 1;
    }

    const caredCustomers = entryList.length;
    return {
      staffId: info.id,
      name: info.name,
      avatarUrl: info.avatarUrl,
      role: info.role,
      isActive: info.isActive,
      caredCustomers,
      orderedCustomers,
      orders,
      cancelledOrders,
      revenue,
      completedRevenue,
      conversionRate: caredCustomers > 0 ? Math.round((orderedCustomers / caredCustomers) * 1000) / 10 : 0,
    };
  }

  private toCustomerItem(e: MutableCustomerEntry): StaffCustomerItem {
    const countable = e.orders.filter((o) => o.countable);
    return {
      key: e.key,
      conversationId: e.conversationId,
      customerId: e.customerId,
      customerName: e.customerName,
      customerPhone: e.customerPhone,
      customerAvatar: e.customerAvatar,
      platform: e.platform,
      firstAssignedAt: e.firstAssignedAt?.toISOString() ?? null,
      lastActivityAt: e.lastActivityAt?.toISOString() ?? null,
      outboundCount: e.outboundCount,
      hasOrder: countable.length > 0,
      orderRevenue: countable.reduce((sum, o) => sum + o.amount, 0),
      orders: e.orders,
    };
  }

  /** Nạp & quy kết dữ liệu bằng số lượng query cố định (không N+1). */
  private async loadAttribution(tenantId: string, range: DateRange): Promise<Attribution> {
    const createdAt = { gte: range.from, lt: range.to };

    const [users, history, messageGroups, orders] = await Promise.all([
      this.prisma.user.findMany({
        where: { tenantId },
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
          isActive: true,
          role: { select: { name: true } },
        },
      }),
      this.prisma.assignmentHistory.findMany({
        where: { tenantId, toUserId: { not: null }, createdAt },
        select: { toUserId: true, conversationId: true, createdAt: true },
      }),
      this.prisma.message.groupBy({
        by: ['conversationId'],
        where: { tenantId, direction: 'outbound', isAiGenerated: false, createdAt },
        _count: { _all: true },
        _max: { createdAt: true },
      }),
      this.prisma.order.findMany({
        where: { tenantId, createdAt },
        select: {
          id: true,
          orderCode: true,
          conversationId: true,
          customerId: true,
          customerName: true,
          customerPhone: true,
          finalAmount: true,
          totalAmount: true,
          status: true,
          source: true,
          createdById: true,
          assignedStaffId: true,
          createdAt: true,
        },
      }),
    ]);

    const staffMap = new Map<string, StaffInfo>();
    const roleById = new Map<string, string>();
    for (const u of users) {
      const role = u.role?.name ?? 'staff';
      roleById.set(u.id, role);
      staffMap.set(u.id, {
        id: u.id,
        name: u.displayName || u.username,
        avatarUrl: u.avatarUrl,
        role,
        isActive: u.isActive,
      });
    }

    const conversationIds = new Set<string>();
    history.forEach((h) => conversationIds.add(h.conversationId));
    messageGroups.forEach((m) => conversationIds.add(m.conversationId));
    (orders as OrderRow[]).forEach((o) => o.conversationId && conversationIds.add(o.conversationId));

    const conversations: ConversationRow[] = conversationIds.size
      ? await this.prisma.conversation.findMany({
          where: { tenantId, id: { in: Array.from(conversationIds) } },
          select: {
            id: true,
            platform: true,
            title: true,
            avatarUrl: true,
            assignedUserId: true,
            customer: { select: { id: true, name: true, phone: true, avatarUrl: true } },
          },
        })
      : [];
    const conversationMap = new Map(conversations.map((c) => [c.id, c]));

    const entries = new Map<string, Map<string, MutableCustomerEntry>>();
    const getEntry = (staffId: string, key: string, seed: () => MutableCustomerEntry): MutableCustomerEntry => {
      let perStaff = entries.get(staffId);
      if (!perStaff) {
        perStaff = new Map();
        entries.set(staffId, perStaff);
      }
      let entry = perStaff.get(key);
      if (!entry) {
        entry = seed();
        perStaff.set(key, entry);
      }
      return entry;
    };
    const touch = (entry: MutableCustomerEntry, at: Date | null): void => {
      if (at && (!entry.lastActivityAt || at > entry.lastActivityAt)) entry.lastActivityAt = at;
    };
    const seedFromConversation = (conversationId: string): MutableCustomerEntry => {
      const conv = conversationMap.get(conversationId);
      return {
        key: conversationId,
        conversationId,
        customerId: conv?.customer?.id ?? null,
        customerName: conv?.customer?.name || conv?.title || 'Khách hàng',
        customerPhone: conv?.customer?.phone ?? null,
        customerAvatar: conv?.customer?.avatarUrl || conv?.avatarUrl || null,
        platform: conv?.platform ?? null,
        firstAssignedAt: null,
        lastActivityAt: null,
        outboundCount: 0,
        orders: [],
      };
    };

    // 1. Hội thoại được giao trong kỳ
    for (const h of history) {
      if (!h.toUserId) continue;
      const entry = getEntry(h.toUserId, h.conversationId, () => seedFromConversation(h.conversationId));
      if (!entry.firstAssignedAt || h.createdAt < entry.firstAssignedAt) entry.firstAssignedAt = h.createdAt;
      touch(entry, h.createdAt);
    }

    // 2. Hội thoại NV phụ trách có nhắn tin trong kỳ
    for (const m of messageGroups) {
      const staffId = conversationMap.get(m.conversationId)?.assignedUserId;
      if (!staffId) continue;
      const entry = getEntry(staffId, m.conversationId, () => seedFromConversation(m.conversationId));
      entry.outboundCount += m._count._all;
      touch(entry, m._max.createdAt);
    }

    // 3. Đơn hàng → tính công
    for (const o of orders as OrderRow[]) {
      const conv = o.conversationId ? conversationMap.get(o.conversationId) : undefined;
      const staffId = this.resolveOrderOwner(o, conv?.assignedUserId ?? null, roleById);
      if (!staffId || !staffMap.has(staffId)) continue;

      const key = o.conversationId ?? (o.customerId ? `customer:${o.customerId}` : `order:${o.id}`);
      const entry = getEntry(staffId, key, () =>
        o.conversationId
          ? seedFromConversation(o.conversationId)
          : {
              key,
              conversationId: null,
              customerId: o.customerId,
              customerName: o.customerName || 'Khách hàng',
              customerPhone: o.customerPhone || null,
              customerAvatar: null,
              platform: null,
              firstAssignedAt: null,
              lastActivityAt: null,
              outboundCount: 0,
              orders: [],
            },
      );
      entry.orders.push({
        id: o.id,
        orderCode: o.orderCode,
        amount: this.orderAmount(o),
        status: o.status,
        source: o.source,
        createdAt: o.createdAt.toISOString(),
        countable: o.status !== NON_COMMISSION_STATUS,
      });
      touch(entry, o.createdAt);
    }

    this.logger.debug(
      `Attribution tenant=${tenantId}: ${history.length} assignments, ${messageGroups.length} chatted conversations, ${orders.length} orders`,
    );
    return { staffMap, entries };
  }

  private resolveOrderOwner(
    order: Pick<OrderRow, 'createdById' | 'assignedStaffId'>,
    conversationAssignee: string | null,
    roleById: Map<string, string>,
  ): string | null {
    if (order.createdById && roleById.get(order.createdById) === 'staff') {
      return order.createdById;
    }
    return conversationAssignee ?? order.assignedStaffId ?? order.createdById ?? null;
  }
}

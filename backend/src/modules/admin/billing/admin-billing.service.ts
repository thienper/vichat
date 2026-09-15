import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma.service';
import { MAX_PAGE_SIZE } from '../../../shared/utils/pagination.util';
import { applyPaidOrder } from '../../../shared/helpers/apply-paid-order';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { MailerService } from '../../../infra/mailer.service';
import { AdminNotificationService } from '../notification/admin-notification.service';
import { PackageFeaturesService } from '../../package-features/package-features.service';
import { validateFeatureFlags } from '../../package-features/feature-flags-validator';
import { CreatePackageDto, PACKAGE_BADGES, PackageBadge } from './dto/create-package.dto';
import {
  CancelOrderDto,
  ListOrdersDto,
  ORDER_METHODS,
  ORDER_STATUSES,
} from './dto/list-orders.dto';
import { BillingStatsDto } from './dto/billing-stats.dto';
import { QueryBillingStatsDto } from './dto/query-billing-stats.dto';

@Injectable()
export class AdminBillingService {
  private readonly logger = new Logger(AdminBillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    private readonly mailerService: MailerService,
    private readonly adminNotificationService: AdminNotificationService,
    private readonly packageFeatures: PackageFeaturesService,
  ) {}

  // ════════════════════════════════════════════════════════
  //  PACKAGES
  // ════════════════════════════════════════════════════════

  /**
   * Trả về TOÀN BỘ packages (kèm tenantCount). Cố tình không phân trang — đây là
   * dữ liệu tham chiếu, render dạng card/dropdown. `MAX_PAGE_SIZE` chỉ là safety
   * cap phòng findMany vô tận.
   */
  async listPackages() {
    return this.prisma.package.findMany({
      where: {
        slug: { in: ['free', 'pro', 'enterprise'] },
      },
      include: { _count: { select: { tenants: true } } },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: MAX_PAGE_SIZE,
    });
  }

  async createPackage(
    dto: CreatePackageDto,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.package.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`Slug "${dto.slug}" đã được sử dụng cho gói khác`);
    }

    // Validate featureFlags theo registry trước khi persist — ngăn admin save
    // giá trị không hợp lệ (vd. antiban: 'foo' thay vì 'none'/'basic'/'advanced').
    const validated = validateFeatureFlags(dto.featureFlags ?? {}, { mode: 'lenient' });

    const created = await this.prisma.package.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        badge: (dto.badge ?? 'none') as PackageBadge,
        priceMonthly: dto.priceMonthly,
        discount6mPercent: dto.discount6mPercent ?? 0,
        discount12mPercent: dto.discount12mPercent ?? 0,
        maxZaloAccounts: dto.maxZaloAccounts,
        maxFacebookAccounts: dto.maxFacebookAccounts ?? 0,
        maxTelegramAccounts: dto.maxTelegramAccounts ?? 0,
        maxTiktokAccounts: dto.maxTiktokAccounts ?? 0,
        aiMonthlyQuota: dto.aiMonthlyQuota ?? 0,
        trialDurationDays: dto.trialDurationDays ?? 0,
        maxStaff: dto.maxStaff,
        featureFlags: validated.flags as Prisma.InputJsonValue,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_PACKAGE',
      entityType: 'package',
      entityId: String(created.id),
      newValue: created as unknown as Record<string, unknown>,
    });

    // Invalidate toàn bộ cache feature/quota — có thể tenant đang dùng gói mới.
    this.packageFeatures.invalidateAll();

    return created;
  }

  async updatePackage(
    id: number,
    data: Partial<CreatePackageDto>,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.package.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy gói dịch vụ với ID: ${id}`);
    }

    if (data.slug && data.slug !== existing.slug) {
      const conflict = await this.prisma.package.findUnique({
        where: { slug: data.slug },
      });
      if (conflict) {
        throw new ConflictException(`Slug "${data.slug}" đã được sử dụng`);
      }
    }

    if (data.badge && !PACKAGE_BADGES.includes(data.badge)) {
      throw new BadRequestException(`Badge "${data.badge}" không hợp lệ`);
    }

    // Validate featureFlags trước khi persist (chỉ khi admin gửi field này).
    let validatedFlags: Record<string, unknown> | undefined;
    if (data.featureFlags !== undefined) {
      validatedFlags = validateFeatureFlags(data.featureFlags, { mode: 'lenient' }).flags;
    }

    const updated = await this.prisma.package.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.badge !== undefined ? { badge: data.badge } : {}),
        ...(data.priceMonthly !== undefined ? { priceMonthly: data.priceMonthly } : {}),
        ...(data.discount6mPercent !== undefined
          ? { discount6mPercent: data.discount6mPercent }
          : {}),
        ...(data.discount12mPercent !== undefined
          ? { discount12mPercent: data.discount12mPercent }
          : {}),
        ...(data.maxZaloAccounts !== undefined
          ? { maxZaloAccounts: data.maxZaloAccounts }
          : {}),
        ...(data.maxFacebookAccounts !== undefined
          ? { maxFacebookAccounts: data.maxFacebookAccounts }
          : {}),
        ...(data.maxTelegramAccounts !== undefined
          ? { maxTelegramAccounts: data.maxTelegramAccounts }
          : {}),
        ...(data.maxTiktokAccounts !== undefined
          ? { maxTiktokAccounts: data.maxTiktokAccounts }
          : {}),
        ...(data.aiMonthlyQuota !== undefined ? { aiMonthlyQuota: data.aiMonthlyQuota } : {}),
        ...(data.trialDurationDays !== undefined
          ? { trialDurationDays: data.trialDurationDays }
          : {}),
        ...(data.maxStaff !== undefined ? { maxStaff: data.maxStaff } : {}),
        ...(data.featureFlags !== undefined
          ? { featureFlags: (validatedFlags ?? data.featureFlags) as Prisma.InputJsonValue }
          : {}),
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_PACKAGE',
      entityType: 'package',
      entityId: String(id),
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    // Invalidate cache của mọi tenant đang dùng gói này — quota/flag đã thay đổi.
    this.packageFeatures.invalidateAll();

    return updated;
  }

  /**
   * Soft delete: set isActive=false. Block nếu còn tenant đang dùng gói này.
   */
  async disablePackage(id: number, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.package.findUnique({
      where: { id },
      include: { _count: { select: { tenants: true } } },
    });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy gói dịch vụ với ID: ${id}`);
    }
    if (existing._count.tenants > 0) {
      throw new ConflictException(
        `Không thể ẩn gói này vì đang có ${existing._count.tenants} doanh nghiệp sử dụng`,
      );
    }

    const updated = await this.prisma.package.update({
      where: { id },
      data: { isActive: false },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DISABLE_PACKAGE',
      entityType: 'package',
      entityId: String(id),
      // Capture full row để forensics đầy đủ ("ai ẩn gói nào, khi nào") —
      // đồng nhất với UPDATE_PACKAGE.
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    this.packageFeatures.invalidateAll();

    return updated;
  }

  /**
   * Trả metadata của toàn bộ feature flag & quota trong registry.
   * Admin UI dùng để render form động — không cần hardcode label/description.
   */
  getPackageRegistry() {
    return this.packageFeatures.listRegistry();
  }

  /**
   * Danh sách các shop đang dùng gói này + ngày hết hạn — dùng cho modal
   * "Khách hàng của gói" trong admin.
   */
  async getPackageTenants(packageId: number, page = 1, limit = 20) {
    const pkg = await this.prisma.package.findUnique({ where: { id: packageId } });
    if (!pkg) {
      throw new NotFoundException(`Không tìm thấy gói dịch vụ với ID: ${packageId}`);
    }

    const skip = (page - 1) * limit;
    const where = { packageId };

    const [items, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        orderBy: { paidUntil: { sort: 'desc', nulls: 'last' } },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          paidUntil: true,
          trialEndsAt: true,
          isActive: true,
          createdAt: true,
          users: {
            take: 1,
            orderBy: { createdAt: 'asc' },
            select: { email: true, displayName: true, role: { select: { name: true } } },
          },
        },
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      items: items.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        paidUntil: t.paidUntil,
        trialEndsAt: t.trialEndsAt,
        isActive: t.isActive,
        createdAt: t.createdAt,
        ownerEmail: t.users[0]?.email ?? null,
        ownerName: t.users[0]?.displayName ?? null,
        ownerRole: t.users[0]?.role?.name ?? null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ════════════════════════════════════════════════════════
  //  STATS (4 KPI cards)
  // ════════════════════════════════════════════════════════

  async getStats(query?: QueryBillingStatsDto): Promise<BillingStatsDto> {
    const period = query?.period || 'all';
    let startDate: Date | undefined;
    let endDate: Date | undefined;
    let periodLabel = 'Toàn thời gian';

    const now = new Date();

    switch (period) {
      case 'today': {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        periodLabel = 'Hôm nay';
        break;
      }
      case 'yesterday': {
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        startDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          0,
          0,
          0,
          0,
        );
        endDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          23,
          59,
          59,
          999,
        );
        periodLabel = 'Hôm qua';
        break;
      }
      case '7_days': {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        periodLabel = '7 ngày qua';
        break;
      }
      case '30_days': {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = now;
        periodLabel = '30 ngày qua';
        break;
      }
      case 'this_month': {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        endDate = now;
        periodLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`;
        break;
      }
      case 'last_month': {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        periodLabel = `Tháng ${startDate.getMonth() + 1}/${startDate.getFullYear()}`;
        break;
      }
      case 'custom': {
        if (query?.from) {
          startDate = new Date(query.from);
        }
        if (query?.to) {
          const toDate = new Date(query.to);
          toDate.setHours(23, 59, 59, 999);
          endDate = toDate;
        }
        const fromStr = query?.from ? new Date(query.from).toLocaleDateString('vi-VN') : '...';
        const toStr = query?.to ? new Date(query.to).toLocaleDateString('vi-VN') : '...';
        periodLabel = `Từ ${fromStr} đến ${toStr}`;
        break;
      }
      case 'all':
      default: {
        startDate = undefined;
        endDate = undefined;
        periodLabel = 'Toàn thời gian';
        break;
      }
    }

    const paidWhere: Prisma.PaymentOrderWhereInput = {
      status: 'paid',
      ...(startDate || endDate
        ? {
            paidAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    };

    const totalOrdersWhere: Prisma.PaymentOrderWhereInput = {
      ...(startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    };

    const [periodAgg, paidCount, pendingCount, totalOrdersCount, bestSeller] = await Promise.all([
      this.prisma.paymentOrder.aggregate({
        _sum: { amount: true },
        where: paidWhere,
      }),
      this.prisma.paymentOrder.count({
        where: paidWhere,
      }),
      this.prisma.paymentOrder.count({
        where: { status: 'pending' },
      }),
      this.prisma.paymentOrder.count({
        where: totalOrdersWhere,
      }),
      this.prisma.paymentOrder.groupBy({
        by: ['packageId'],
        where: paidWhere,
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 1,
      }),
    ]);

    let bestSellerPackage: BillingStatsDto['bestSellerPackage'] = null;
    if (bestSeller.length > 0) {
      const winner = bestSeller[0];
      const pkg = await this.prisma.package.findUnique({
        where: { id: winner.packageId },
        select: { id: true, name: true, slug: true },
      });
      if (pkg) {
        bestSellerPackage = {
          id: pkg.id,
          name: pkg.name,
          slug: pkg.slug,
          revenue: winner._sum.amount ?? 0,
        };
      }
    }

    const revenue = periodAgg._sum.amount ?? 0;

    return {
      revenueThisMonth: revenue,
      paidOrdersThisMonth: paidCount,
      pendingOrders: pendingCount,
      bestSellerPackage,

      revenue,
      paidOrdersCount: paidCount,
      pendingOrdersCount: pendingCount,
      totalOrdersCount,
      period,
      periodLabel,
    };
  }

  // ════════════════════════════════════════════════════════
  //  PAYMENT ORDERS
  // ════════════════════════════════════════════════════════

  async listOrders(query: ListOrdersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.method && (ORDER_METHODS as readonly string[]).includes(query.method)) {
      where.method = query.method;
    }
    if (query.orderCode) {
      where.orderCode = { contains: query.orderCode, mode: 'insensitive' };
    }
    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) (where.createdAt as Record<string, unknown>).gte = new Date(query.from);
      if (query.to) (where.createdAt as Record<string, unknown>).lte = new Date(query.to);
    }

    // Hook `usePaginatedList` gửi key `search`; một số caller có thể gửi `q`.
    // Cả hai alias đều resolve về cùng logic (tên shop / email / orderCode).
    const searchTerm = (query.search ?? query.q)?.trim();

    // Tìm theo tên shop hoặc email user tạo đơn → resolve tenantIds/userIds trước.
    let tenantIdFilter: string[] | undefined;
    if (searchTerm) {
      // Cap 1000 đủ cho bộ data admin SaaS cỡ trung (vài nghìn shop); nếu vượt
      // thì chấp nhận thiếu một vài match ở cuối — admin search box không phải
      // search engine nên trade-off hiệu năng/đầy-đủ là hợp lý.
      const MATCH_CAP = 1000;
      const [tenants, users] = await Promise.all([
        this.prisma.tenant.findMany({
          where: {
            OR: [
              { name: { contains: searchTerm, mode: 'insensitive' } },
              { slug: { contains: searchTerm, mode: 'insensitive' } },
            ],
          },
          select: { id: true },
          take: MATCH_CAP,
        }),
        this.prisma.user.findMany({
          where: { email: { contains: searchTerm, mode: 'insensitive' } },
          select: { id: true },
          take: MATCH_CAP,
        }),
      ]);
      tenantIdFilter = Array.from(
        new Set([...tenants.map((t) => t.id), ...users.map((u) => u.id)]),
      );
      if (tenantIdFilter.length === 0) {
        // Không match shop/user nào → trả về rỗng luôn để tránh full scan.
        return { items: [], total: 0, page, limit, totalPages: 0 };
      }
      where.OR = [
        { tenantId: { in: tenantIdFilter } },
        { userId: { in: tenantIdFilter } },
        { orderCode: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.paymentOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.paymentOrder.count({ where }),
    ]);

    // Attach tenant names + owner emails
    const tenantIds = [...new Set(items.map((o) => o.tenantId))];
    const userIds = [...new Set(items.map((o) => o.userId))];
    const [tenants, users] = await Promise.all([
      this.prisma.tenant.findMany({
        where: { id: { in: tenantIds } },
        select: { id: true, name: true, slug: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, email: true, displayName: true },
      }),
    ]);
    const tenantMap = new Map(tenants.map((t) => [t.id, t]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    return {
      items: items.map((item) => ({
        ...item,
        tenantName: tenantMap.get(item.tenantId)?.name ?? 'Không xác định',
        tenantSlug: tenantMap.get(item.tenantId)?.slug ?? null,
        userEmail: userMap.get(item.userId)?.email ?? null,
        userName: userMap.get(item.userId)?.displayName ?? null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOrderDetail(orderId: string) {
    const order = await this.prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn thanh toán với ID: ${orderId}`);
    }
    const [tenant, user, pkg] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: order.tenantId },
        select: { id: true, name: true, slug: true, paidUntil: true, packageId: true },
      }),
      this.prisma.user.findUnique({
        where: { id: order.userId },
        select: { id: true, email: true, displayName: true, phone: true },
      }),
      this.prisma.package.findUnique({
        where: { id: order.packageId },
        select: { id: true, name: true, slug: true, priceMonthly: true },
      }),
    ]);

    return { ...order, tenant, user, package: pkg };
  }

  /**
   * Manual confirm — fix bug phiên bản cũ:
   *  - bọc trong $transaction
   *  - dùng applyPaidOrder helper (giống webhook) → set hasUsedTrial, tạo
   *    Subscription row, cancel pending siblings, kẹp 90 ngày
   *  - gửi in-app notification + email chúc mừng (best-effort, không chặn
   *    luồng chính nếu SMTP/Notification fail)
   */
  async manualConfirmOrder(
    orderId: string,
    adminId: string,
    adminEmail?: string,
  ) {
    const order = await this.prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn thanh toán với ID: ${orderId}`);
    }
    if (order.status !== 'pending') {
      throw new BadRequestException(
        `Đơn hàng đang ở trạng thái "${order.status}" — không thể duyệt`,
      );
    }

    const now = new Date();
    const txnRef = `MANUAL_ADMIN_${adminId.slice(0, 8)}_${Date.now()}`;

    let result: Awaited<ReturnType<typeof applyPaidOrder>>;
    try {
      result = await this.prisma.$transaction(async (tx) => {
        await tx.paymentOrder.update({
          where: { id: orderId },
          data: { status: 'paid', paidAt: now, txnRef },
        });
        return applyPaidOrder(
          tx,
          {
            id: order.id,
            tenantId: order.tenantId,
            packageId: order.packageId,
            months: order.months,
          },
          now,
        );
      });
    } catch (err) {
      this.logger.error(
        `manualConfirmOrder: transaction failed for order ${orderId}: ${(err as Error).message}`,
      );
      throw err;
    } finally {
      // Luôn invalidate cache dù transaction thành công hay rollback — đảm bảo
      // mọi instance Redis drop cache cho tenant này. Cost: 1 Redis DEL khi
      // lỗi (acceptable).
      this.packageFeatures.invalidateTenant(order.tenantId);
    }

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'MANUAL_CONFIRM_PAYMENT',
      entityType: 'payment_order',
      entityId: orderId,
      oldValue: { status: order.status },
      newValue: {
        status: 'paid',
        amount: order.amount,
        tenantId: order.tenantId,
        newEndDate: result.newEndDate.toISOString(),
        txnRef,
      },
    });

    // Best-effort side effects (không block response nếu fail)
    await this.sendPaymentConfirmedNotifications(order, result.newEndDate).catch((err) =>
      this.logger.warn(`Notification side-effect failed: ${(err as Error).message}`),
    );

    return this.getOrderDetail(orderId);
  }

  async cancelOrder(
    orderId: string,
    dto: CancelOrderDto,
    adminId: string,
    adminEmail?: string,
  ) {
    const order = await this.prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn thanh toán với ID: ${orderId}`);
    }
    if (order.status !== 'pending') {
      throw new BadRequestException(
        `Chỉ có thể hủy đơn đang chờ thanh toán (hiện tại: "${order.status}")`,
      );
    }

    const updated = await this.prisma.paymentOrder.update({
      where: { id: orderId },
      data: {
        status: 'cancelled',
        metadata: {
          ...((order.metadata as Record<string, unknown>) ?? {}),
          cancelledBy: adminId,
          cancelledAt: new Date().toISOString(),
          cancelReason: dto.reason ?? null,
        },
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CANCEL_ORDER',
      entityType: 'payment_order',
      entityId: orderId,
      oldValue: { status: order.status },
      newValue: { status: 'cancelled', reason: dto.reason ?? null },
    });

    return updated;
  }

  /**
   * Gửi notification + email khi đơn được duyệt thủ công.
   * Best-effort — lỗi chỉ log warn, không throw.
   */
  private async sendPaymentConfirmedNotifications(
    order: { id: string; tenantId: string; packageId: number; amount: number; orderCode: string },
    newEndDate: Date,
  ) {
    const [tenant, pkg] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: order.tenantId },
        select: { id: true, name: true },
      }),
      this.prisma.package.findUnique({
        where: { id: order.packageId },
        select: { id: true, name: true },
      }),
    ]);
    if (!tenant) return;

    // Escape tất cả string user/admin-controlled trước khi nhúng vào HTML hoặc
    // notification content. orderCode là format VC[A-F0-9]{8} nên an toàn nhưng
    // escape cho đồng nhất.
    const safeName = AdminBillingService.escapeHtml(pkg?.name ?? 'N/A');
    const safeOrderCode = AdminBillingService.escapeHtml(order.orderCode);
    const safeTenantName = AdminBillingService.escapeHtml(tenant.name);
    const formattedDate = newEndDate.toLocaleDateString('vi-VN');

    // 1) In-app system notification cho tenant owner
    await this.adminNotificationService.createNotification(
      {
        title: 'Thanh toán đã được xác nhận',
        content: `Đơn ${safeOrderCode} cho gói "${safeName}" đã được admin duyệt. Gói của bạn có hiệu lực đến ${formattedDate}.`,
        type: 'success',
        targetType: 'specific_tenants',
        targetFilter: { tenantIds: [tenant.id] },
        displayType: 'bell',
        linkUrl: '/dashboard/settings/payment',
      },
      'system',
      'system@vichat.local',
    );

    // 2) Email tới owner (nếu lookup được)
    const owner = await this.prisma.user.findFirst({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'asc' },
      select: { email: true, displayName: true },
    });
    if (owner?.email) {
      const safeOwnerName = AdminBillingService.escapeHtml(owner.displayName ?? 'Quý khách');
      await this.mailerService.sendCustomEmail(
        owner.email,
        `[ViChat] Thanh toán đơn ${safeOrderCode} đã được xác nhận`,
        `
          <div style="font-family: 'Segoe UI', Tahoma, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background:#fff; border:1px solid #e2e8f0; border-radius:16px;">
            <h2 style="color:#0f172a; margin:0 0 12px;">Thanh toán thành công 🎉</h2>
            <p style="color:#334155; font-size:14px; line-height:1.6;">
              Xin chào <strong>${safeOwnerName}</strong>,
            </p>
            <p style="color:#334155; font-size:14px; line-height:1.6;">
              Đơn hàng <strong>${safeOrderCode}</strong> cho gói
              <strong>${safeName}</strong> của shop
              <strong>${safeTenantName}</strong> đã được admin xác nhận thủ công.
            </p>
            <p style="color:#334155; font-size:14px;">
              • Số tiền: <strong>${order.amount.toLocaleString('vi-VN')} đ</strong><br/>
              • Có hiệu lực đến: <strong>${formattedDate}</strong>
            </p>
            <p style="color:#64748b; font-size:12px; margin-top:24px;">
              Cảm ơn bạn đã sử dụng ViChat!
            </p>
          </div>
        `,
        'ViChat Billing',
      );
    }
  }

  /**
   * Escape HTML entities cho string trước khi nhúng vào HTML/notification content.
   * Tránh stored XSS khi displayName/tenant.name/pkg.name chứa `<script>`/`<img onerror>`.
   */
  private static escapeHtml(input: string): string {
    return input.replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&':
          return '&amp;';
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '"':
          return '&quot;';
        case "'":
          return '&#39;';
        default:
          return ch;
      }
    });
  }
}

// Re-export để controller import nếu cần
export { ORDER_STATUSES, ORDER_METHODS };

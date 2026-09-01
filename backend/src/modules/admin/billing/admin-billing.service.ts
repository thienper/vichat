import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { MAX_PAGE_SIZE } from '../../../shared/utils/pagination.util';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

@Injectable()
export class AdminBillingService {
  private readonly logger = new Logger(AdminBillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  // ── PACKAGES ──────────────────────────────────────────

  async listPackages() {
    return this.prisma.package.findMany({
      include: {
        _count: { select: { tenants: true } },
      },
      orderBy: { id: 'asc' },
      // Bảng gói dịch vụ là dữ liệu tham chiếu (vài bậc giá) và được render dạng
      // card/dropdown nên không phân trang. Vẫn chặn trần để findMany không bao giờ
      // là một query không giới hạn.
      take: MAX_PAGE_SIZE,
    });
  }

  async updatePackage(
    id: number,
    data: {
      name?: string;
      priceMonthly?: number;
      maxZaloAccounts?: number;
      maxStaff?: number;
      featureFlags?: Record<string, unknown>;
    },
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.package.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy gói dịch vụ với ID: ${id}`);
    }

    const updated = await this.prisma.package.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.priceMonthly !== undefined ? { priceMonthly: data.priceMonthly } : {}),
        ...(data.maxZaloAccounts !== undefined ? { maxZaloAccounts: data.maxZaloAccounts } : {}),
        ...(data.maxStaff !== undefined ? { maxStaff: data.maxStaff } : {}),
        ...(data.featureFlags ? { featureFlags: data.featureFlags as object } : {}),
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

    return updated;
  }

  // ── PAYMENT ORDERS ────────────────────────────────────

  async listOrders(
    page = 1,
    limit = 20,
    status?: string,
    orderCode?: string,
  ) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (orderCode) {
      where.orderCode = { contains: orderCode, mode: 'insensitive' };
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

    // Attach tenant names
    const tenantIds = [...new Set(items.map((o) => o.tenantId))];
    const tenants = await this.prisma.tenant.findMany({
      where: { id: { in: tenantIds } },
      select: { id: true, name: true },
    });

    const tenantMap = new Map(tenants.map((t) => [t.id, t.name]));

    return {
      items: items.map((item) => ({
        ...item,
        tenantName: tenantMap.get(item.tenantId) || 'Không xác định',
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async manualConfirmOrder(
    orderId: string,
    adminId: string,
    adminEmail?: string,
  ) {
    const order = await this.prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn thanh toán với ID: ${orderId}`);
    }

    if (order.status === 'paid') {
      throw new BadRequestException('Đơn hàng này đã được xác nhận thanh toán trước đó');
    }

    const paidAt = new Date();
    const updatedOrder = await this.prisma.paymentOrder.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        paidAt,
        txnRef: `MANUAL_ADMIN_${Date.now()}`,
      },
    });

    // Update tenant paidUntil
    const tenant = await this.prisma.tenant.findUnique({ where: { id: order.tenantId } });
    if (tenant) {
      const currentPaid = tenant.paidUntil ? new Date(tenant.paidUntil) : new Date();
      const baseDate = currentPaid > new Date() ? currentPaid : new Date();
      baseDate.setMonth(baseDate.getMonth() + (order.months || 1));

      await this.prisma.tenant.update({
        where: { id: order.tenantId },
        data: {
          packageId: order.packageId,
          paidUntil: baseDate,
          isActive: true,
        },
      });
    }

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'MANUAL_CONFIRM_PAYMENT',
      entityType: 'payment_order',
      entityId: orderId,
      newValue: { status: 'paid', amount: order.amount, tenantId: order.tenantId },
    });

    return updatedOrder;
  }
}

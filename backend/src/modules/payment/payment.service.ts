import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ConflictException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../infra/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { SepayWebhookDto } from './dto/sepay-webhook.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureDefaultPackages();
    } catch (err) {
      this.logger.warn(`Failed to auto-seed packages on startup: ${err}`);
    }
  }

  /**
   * Đảm bảo 3 gói dịch vụ chuẩn (free, pro, enterprise) luôn tồn tại trong DB.
   */
  async ensureDefaultPackages(): Promise<void> {
    const PACKAGES = [
      {
        id: 1,
        name: 'free',
        priceMonthly: 0,
        maxZaloAccounts: 1,
        maxStaff: 1,
        featureFlags: { ai: true, aiMessagesLimit: 100, antiban: 'basic', broadcast: false },
      },
      {
        id: 2,
        name: 'pro',
        priceMonthly: 2000,
        maxZaloAccounts: 5,
        maxStaff: -1,
        featureFlags: { ai: true, aiMessagesLimit: 5000, antiban: 'advanced', broadcast: true, crm: true },
      },
      {
        id: 3,
        name: 'enterprise',
        priceMonthly: 0,
        maxZaloAccounts: -1,
        maxStaff: -1,
        featureFlags: { ai: true, aiMessagesLimit: -1, antiban: 'advanced', broadcast: true, crm: true, custom: true },
      },
    ] as const;

    for (const pkg of PACKAGES) {
      await this.prisma.package.upsert({
        where: { id: pkg.id },
        update: {
          name: pkg.name,
          priceMonthly: pkg.priceMonthly,
          maxZaloAccounts: pkg.maxZaloAccounts,
          maxStaff: pkg.maxStaff,
          featureFlags: pkg.featureFlags,
        },
        create: pkg,
      });
    }
    this.logger.log('Default subscription packages verified.');
  }

  // ── Public: Danh sách gói ────────────────────────
  async getPackages(): Promise<{ id: number; name: string; priceMonthly: number; maxZaloAccounts: number; maxStaff: number; featureFlags: unknown }[]> {
    return this.prisma.package.findMany({
      select: {
        id: true,
        name: true,
        priceMonthly: true,
        maxZaloAccounts: true,
        maxStaff: true,
        featureFlags: true,
      },
      orderBy: { priceMonthly: 'asc' },
    });
  }

  // ── Tạo đơn thanh toán ──────────────────────────
  async createOrder(
    userId: string,
    tenantId: string,
    dto: CreateOrderDto,
  ): Promise<{
    orderId: string;
    orderCode: string;
    amount: number;
    qrUrl: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    expiresAt: Date;
  }> {
    // 1. Validate package
    const pkg = await this.prisma.package.findUnique({
      where: { id: dto.packageId },
    });
    if (!pkg) {
      throw new NotFoundException('Gói dịch vụ không tồn tại');
    }
    if (pkg.priceMonthly <= 0) {
      throw new BadRequestException('Gói miễn phí không cần thanh toán');
    }

    // 2. Validate số tháng: 1 đến 3 tháng
    const months = Math.min(Math.max(dto.months || 1, 1), 3);

    // 3. Kiểm tra giới hạn gia hạn: tối đa 3 tháng
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) {
      throw new NotFoundException('Thông tin doanh nghiệp không tồn tại');
    }

    // 3. Kiểm tra giới hạn gia hạn cứng: Tổng thời hạn sau gia hạn KHÔNG ĐƯỢC VƯỢT QUÁ 90 NGÀY (3 tháng)
    // Nếu đang trong thời gian dùng thử (Trial), cộng dồn số ngày dùng thử còn lại
    const now = new Date();
    const currentEnd =
      tenant.paidUntil && tenant.paidUntil > now
        ? tenant.paidUntil
        : tenant.trialEndsAt && tenant.trialEndsAt > now && !tenant.hasUsedTrial
        ? tenant.trialEndsAt
        : now;

    // Tính ngày kết thúc dự kiến sau khi cộng thêm số tháng
    const projectedEndDate = new Date(currentEnd);
    projectedEndDate.setMonth(projectedEndDate.getMonth() + months);

    const maxAllowedEnd = new Date(now);
    maxAllowedEnd.setDate(maxAllowedEnd.getDate() + 90); // Tối đa 90 ngày từ hôm nay

    if (projectedEndDate > maxAllowedEnd) {
      const remainingDays = Math.ceil((currentEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const maxAllowedMonths = Math.max(0, Math.floor((90 - remainingDays) / 30));

      if (maxAllowedMonths <= 0) {
        throw new BadRequestException(
          `Gói của bạn hiện còn ${remainingDays} ngày sử dụng (đã đạt giới hạn tối đa 90 ngày). Bạn chỉ có thể gia hạn tiếp khi thời hạn còn dưới 60 ngày.`,
        );
      } else {
        throw new BadRequestException(
          `Gói của bạn còn ${remainingDays} ngày. Bạn chỉ có thể gia hạn thêm tối đa ${maxAllowedMonths} tháng nữa để đảm bảo tổng thời gian không vượt quá 90 ngày.`,
        );
      }
    }

    // 4. Kiểm tra nếu đang có đơn pending còn hiệu lực -> Bắt buộc hoàn tất hoặc hủy trước
    const existingPending = await this.prisma.paymentOrder.findFirst({
      where: {
        tenantId,
        status: 'pending',
        expiresAt: { gt: new Date() },
      },
    });
    if (existingPending) {
      throw new ConflictException(
        `Bạn đang có đơn thanh toán ${existingPending.orderCode} (${existingPending.amount.toLocaleString('vi-VN')}đ) chưa hoàn tất. Vui lòng quét mã hoàn tất thanh toán hoặc bấm Hủy đơn cũ trước khi tạo đơn mới.`,
      );
    }

    // 5. Sinh orderCode unique
    const prefix = this.config.get<string>('SEPAY_ORDER_PREFIX') || 'VC';
    const orderCode = `${prefix}${randomBytes(4).toString('hex').toUpperCase()}`;

    // 6. Tính toán
    const amount = pkg.priceMonthly * months;
    const expiryMinutes = parseInt(this.config.get<string>('SEPAY_ORDER_EXPIRY_MINUTES') || '15', 10);
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    // 7. Sinh QR URL
    const bankAccount = this.config.get<string>('SEPAY_BANK_ACCOUNT') || '';
    const bankName = this.config.get<string>('SEPAY_BANK_NAME') || '';
    const accountName = this.config.get<string>('SEPAY_BANK_ACCOUNT_NAME') || '';
    const qrUrl = this.generateQrUrl(bankAccount, bankName, amount, orderCode);

    // 8. Tạo PaymentOrder
    const finalUserId =
      userId ||
      (await this.prisma.user.findFirst({ where: { tenantId }, select: { id: true } }))?.id ||
      'unknown';

    const order = await this.prisma.paymentOrder.create({
      data: {
        tenantId,
        userId: finalUserId,
        packageId: dto.packageId,
        months,
        amount,
        orderCode,
        expiresAt,
        type: dto.type || 'new',
        metadata: { bankName, accountNumber: bankAccount, accountName, qrUrl },
      },
    });

    this.logger.log(
      `Created order ${order.id} (${orderCode}) for tenant ${tenantId} — ${months} tháng (${amount.toLocaleString('vi-VN')}đ)`,
    );

    return {
      orderId: order.id,
      orderCode,
      amount,
      qrUrl,
      bankName,
      accountNumber: bankAccount,
      accountName,
      expiresAt,
    };
  }

  // ── Lấy chi tiết đơn hàng (cho nút Tiếp tục thanh toán) ──
  async getOrderDetail(
    orderId: string,
    tenantId: string,
  ): Promise<{
    orderId: string;
    orderCode: string;
    amount: number;
    qrUrl: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    expiresAt: Date;
    status: string;
  }> {
    const order = await this.prisma.paymentOrder.findFirst({
      where: { id: orderId, tenantId },
    });
    if (!order) {
      throw new NotFoundException('Đơn thanh toán không tồn tại');
    }

    const meta = (order.metadata || {}) as Record<string, unknown>;
    const bankAccount = (meta.accountNumber as string) || this.config.get<string>('SEPAY_BANK_ACCOUNT') || '';
    const bankName = (meta.bankName as string) || this.config.get<string>('SEPAY_BANK_NAME') || '';
    const accountName = (meta.accountName as string) || this.config.get<string>('SEPAY_BANK_ACCOUNT_NAME') || '';
    const qrUrl = (meta.qrUrl as string) || this.generateQrUrl(bankAccount, bankName, order.amount, order.orderCode);

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      amount: order.amount,
      qrUrl,
      bankName,
      accountNumber: bankAccount,
      accountName,
      expiresAt: order.expiresAt,
      status: order.status,
    };
  }

  // ── Polling trạng thái đơn ───────────────────────
  async getOrderStatus(
    orderId: string,
    tenantId: string,
  ): Promise<{ status: string; paidAt: Date | null }> {
    const order = await this.prisma.paymentOrder.findFirst({
      where: { id: orderId, tenantId },
      select: { status: true, paidAt: true },
    });
    if (!order) {
      throw new NotFoundException('Đơn thanh toán không tồn tại');
    }
    return { status: order.status, paidAt: order.paidAt };
  }

  // ── Hủy đơn pending ─────────────────────────────
  async cancelOrder(orderId: string, tenantId: string): Promise<void> {
    const order = await this.prisma.paymentOrder.findFirst({
      where: { id: orderId, tenantId },
    });
    if (!order) {
      throw new NotFoundException('Đơn thanh toán không tồn tại');
    }
    if (order.status !== 'pending') {
      throw new BadRequestException('Chỉ có thể hủy đơn đang chờ thanh toán');
    }
    await this.prisma.paymentOrder.update({
      where: { id: orderId },
      data: { status: 'cancelled' },
    });
    this.logger.log(`Order ${orderId} cancelled by tenant ${tenantId}`);
  }

  // ── Subscription hiện tại ───────────────────────
  async getSubscription(tenantId: string): Promise<{
    planName: string;
    description: string;
    expiresAt: string;
    daysRemaining: number;
    monthlyPrice: number;
    status: string;
    packageId: number | null;
    hasUsedTrial: boolean;
  }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { package: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant không tồn tại');
    }

    const now = new Date();
    const paidUntil = tenant.paidUntil;
    const trialEndsAt = tenant.trialEndsAt;
    const pkg = tenant.package;

    // Xác định trạng thái
    let status = 'free';
    let expiresAt = '';
    let daysRemaining = 0;

    if (trialEndsAt && trialEndsAt > now && !tenant.hasUsedTrial) {
      status = 'trial';
      expiresAt = trialEndsAt.toLocaleDateString('vi-VN');
      daysRemaining = Math.ceil((trialEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    } else if (paidUntil && paidUntil > now) {
      status = 'active';
      expiresAt = paidUntil.toLocaleDateString('vi-VN');
      daysRemaining = Math.ceil((paidUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    } else if (paidUntil && paidUntil <= now) {
      status = 'expired';
      expiresAt = paidUntil.toLocaleDateString('vi-VN');
      daysRemaining = 0;
    }

    const planDescriptions: Record<string, string> = {
      free: 'Trải nghiệm cá nhân',
      pro: 'Tối ưu cho đội bán hàng',
      enterprise: 'Doanh nghiệp quy mô lớn',
    };

    return {
      planName: pkg?.name || 'free',
      description: planDescriptions[pkg?.name || 'free'] || 'Gói dịch vụ',
      expiresAt,
      daysRemaining,
      monthlyPrice: pkg?.priceMonthly || 0,
      status,
      packageId: tenant.packageId,
      hasUsedTrial: tenant.hasUsedTrial,
    };
  }

  // ── Lịch sử hóa đơn ─────────────────────────────
  async getInvoices(tenantId: string): Promise<{
    id: string;
    orderCode: string;
    planName: string;
    amount: number;
    months: number;
    status: string;
    date: string;
    paidAt: string | null;
    expiresAt: string | null;
    isExpired: boolean;
    qrUrl?: string;
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
  }[]> {
    const orders = await this.prisma.paymentOrder.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Batch load package names
    const packageIds = [...new Set(orders.map((o) => o.packageId))];
    const packages = await this.prisma.package.findMany({
      where: { id: { in: packageIds } },
      select: { id: true, name: true },
    });
    const pkgMap = new Map(packages.map((p) => [p.id, p.name]));
    const now = new Date();

    return orders.map((o) => {
      const meta = (o.metadata || {}) as Record<string, unknown>;
      const bankAccount = (meta.accountNumber as string) || this.config.get<string>('SEPAY_BANK_ACCOUNT') || '';
      const bankName = (meta.bankName as string) || this.config.get<string>('SEPAY_BANK_NAME') || '';
      const accountName = (meta.accountName as string) || this.config.get<string>('SEPAY_BANK_ACCOUNT_NAME') || '';
      const qrUrl = (meta.qrUrl as string) || this.generateQrUrl(bankAccount, bankName, o.amount, o.orderCode);

      return {
        id: o.id,
        orderCode: o.orderCode,
        planName: pkgMap.get(o.packageId) || 'unknown',
        amount: o.amount,
        months: o.months || 1,
        status: o.status,
        date: o.createdAt.toLocaleDateString('vi-VN'),
        paidAt: o.paidAt ? o.paidAt.toLocaleDateString('vi-VN') : null,
        expiresAt: o.expiresAt ? o.expiresAt.toISOString() : null,
        isExpired: o.status === 'pending' && new Date(o.expiresAt) < now,
        qrUrl,
        bankName,
        accountNumber: bankAccount,
        accountName,
      };
    });
  }

  // ── Xử lý Sepay Webhook ──── CORE ──────────────
  async handleSepayWebhook(payload: SepayWebhookDto): Promise<{ success: boolean }> {
    this.logger.log(`Sepay webhook received: id=${payload.id}, amount=${payload.transferAmount}, content="${payload.content}"`);

    // Chỉ xử lý giao dịch tiền VÀO
    if (payload.transferType !== 'in') {
      this.logger.log('Skipping non-inbound transaction');
      return { success: true };
    }

    // Chống duplicate bằng sepayTxnId
    const existingTxn = await this.prisma.paymentOrder.findFirst({
      where: { sepayTxnId: String(payload.id) },
    });
    if (existingTxn) {
      this.logger.warn(`Duplicate webhook for Sepay txn ${payload.id}`);
      return { success: true };
    }

    // Tìm orderCode trong content chuyển khoản
    const prefix = this.config.get<string>('SEPAY_ORDER_PREFIX') || 'VC';
    const regex = new RegExp(`(${prefix}[A-F0-9]{8})`, 'i');
    const matchedCode = payload.code || (payload.content.match(regex)?.[1]);

    if (!matchedCode) {
      this.logger.warn(`No orderCode found in webhook content: "${payload.content}"`);
      return { success: true };
    }

    const orderCode = matchedCode.toUpperCase();

    // Tìm đơn pending khớp
    const order = await this.prisma.paymentOrder.findUnique({
      where: { orderCode },
    });

    if (!order) {
      this.logger.warn(`No PaymentOrder found for code: ${orderCode}`);
      return { success: true };
    }

    if (order.status !== 'pending') {
      this.logger.warn(`Order ${orderCode} already processed (status: ${order.status})`);
      return { success: true };
    }

    // Validate số tiền
    if (payload.transferAmount < order.amount) {
      this.logger.warn(`Payment amount mismatch: expected ${order.amount}, got ${payload.transferAmount}`);
      return { success: true };
    }

    const now = new Date();

    // Validate thời hạn đơn hàng: Nếu đã quá hạn 15 phút -> Chuyển trạng thái để xử lý manual/hoàn tiền
    if (order.expiresAt && order.expiresAt < now) {
      this.logger.warn(
        `Order ${orderCode} expired at ${order.expiresAt.toISOString()}, transfer received at ${now.toISOString()}`,
      );
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: 'expired_transfer',
          txnRef: payload.referenceCode,
          sepayTxnId: String(payload.id),
        },
      });
      return { success: true };
    }

    // ── Confirm thanh toán: sử dụng transaction ──
    const months = order.months || 1;

    await this.prisma.$transaction(async (tx) => {
      // 1. Update PaymentOrder → paid
      await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: 'paid',
          paidAt: now,
          txnRef: payload.referenceCode,
          sepayTxnId: String(payload.id),
        },
      });

      // 2. Tính endDate mới với Hard Cap tối đa 90 ngày từ hôm nay
      const tenant = await tx.tenant.findUnique({
        where: { id: order.tenantId },
      });
      const currentEnd =
        tenant?.paidUntil && tenant.paidUntil > now
          ? tenant.paidUntil
          : tenant?.trialEndsAt && tenant.trialEndsAt > now && !tenant?.hasUsedTrial
          ? tenant.trialEndsAt
          : now;
      const targetEnd = new Date(currentEnd);
      targetEnd.setMonth(targetEnd.getMonth() + months);

      // Giới hạn cứng 90 ngày (3 tháng)
      const absoluteMaxEnd = new Date(now);
      absoluteMaxEnd.setDate(absoluteMaxEnd.getDate() + 90);

      const newEndDate = targetEnd > absoluteMaxEnd ? absoluteMaxEnd : targetEnd;

      // 3. Update Tenant
      await tx.tenant.update({
        where: { id: order.tenantId },
        data: {
          packageId: order.packageId,
          paidUntil: newEndDate,
          hasUsedTrial: true,
        },
      });

      // 4. Tạo Subscription record
      await tx.subscription.create({
        data: {
          tenantId: order.tenantId,
          packageId: order.packageId,
          status: 'active',
          startDate: now,
          endDate: newEndDate,
        },
      });

      // 5. Expire subscription cũ nếu có
      await tx.subscription.updateMany({
        where: {
          tenantId: order.tenantId,
          status: 'active',
          endDate: { lt: now },
        },
        data: { status: 'expired' },
      });

      // 6. Hủy toàn bộ các đơn pending khác của tenant (chống cộng dồn)
      await tx.paymentOrder.updateMany({
        where: {
          tenantId: order.tenantId,
          status: 'pending',
          id: { not: order.id },
        },
        data: { status: 'cancelled' },
      });
    });

    this.logger.log(`Payment confirmed for order ${orderCode} — tenant ${order.tenantId}`);

    return { success: true };
  }

  // ── Hoàn tiền (trong vòng 7 ngày) ───────────────
  async requestRefund(
    orderId: string,
    tenantId: string,
  ): Promise<{ eligible: boolean; message: string }> {
    const order = await this.prisma.paymentOrder.findFirst({
      where: { id: orderId, tenantId, status: 'paid' },
    });
    if (!order) {
      throw new NotFoundException('Đơn thanh toán không tồn tại hoặc chưa thanh toán');
    }

    const daysSincePaid = order.paidAt
      ? (Date.now() - order.paidAt.getTime()) / (1000 * 60 * 60 * 24)
      : Infinity;

    if (daysSincePaid > 7) {
      return {
        eligible: false,
        message: 'Đã quá thời hạn hoàn tiền 7 ngày kể từ ngày thanh toán.',
      };
    }

    // Đánh dấu đơn cần hoàn tiền (xử lý manual qua bank)
    await this.prisma.paymentOrder.update({
      where: { id: orderId },
      data: {
        status: 'refund_requested',
        metadata: {
          ...(order.metadata as Record<string, unknown> || {}),
          refundRequestedAt: new Date().toISOString(),
        },
      },
    });

    this.logger.log(`Refund requested for order ${orderId} — tenant ${tenantId}`);

    return {
      eligible: true,
      message: 'Yêu cầu hoàn tiền đã được ghi nhận. Chúng tôi sẽ xử lý trong 1-3 ngày làm việc.',
    };
  }

  // ── Cron: Expire stale orders ───────────────────
  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireStaleOrders(): Promise<void> {
    const result = await this.prisma.paymentOrder.updateMany({
      where: {
        status: 'pending',
        expiresAt: { lt: new Date() },
      },
      data: { status: 'expired' },
    });
    if (result.count > 0) {
      this.logger.log(`Expired ${result.count} stale payment orders`);
    }
  }

  // ── Cron: Expire subscriptions ──────────────────
  @Cron(CronExpression.EVERY_HOUR)
  async expireSubscriptions(): Promise<void> {
    const now = new Date();

    // 1. Expire subscriptions
    const result = await this.prisma.subscription.updateMany({
      where: {
        status: 'active',
        endDate: { lt: now },
      },
      data: { status: 'expired' },
    });

    if (result.count > 0) {
      this.logger.log(`Expired ${result.count} subscriptions`);
    }

    // 2. Downgrade tenant về free nếu paidUntil hết hạn
    const freePackage = await this.prisma.package.findFirst({
      where: { name: 'free' },
    });
    if (!freePackage) return;

    const expiredTenants = await this.prisma.tenant.findMany({
      where: {
        paidUntil: { lt: now },
        packageId: { not: freePackage.id },
        isActive: true,
      },
      select: { id: true },
    });

    if (expiredTenants.length > 0) {
      await this.prisma.tenant.updateMany({
        where: {
          id: { in: expiredTenants.map((t) => t.id) },
        },
        data: { packageId: freePackage.id },
      });
      this.logger.log(`Downgraded ${expiredTenants.length} tenants to free plan`);
    }

    // 3. Trial hết hạn → đánh dấu hasUsedTrial
    const expiredTrials = await this.prisma.tenant.updateMany({
      where: {
        trialEndsAt: { lt: now },
        hasUsedTrial: false,
      },
      data: { hasUsedTrial: true },
    });
    if (expiredTrials.count > 0) {
      this.logger.log(`Marked ${expiredTrials.count} tenants as trial-used`);
    }
  }

  // ── Utility: Sinh VietQR URL ────────────────────
  private generateQrUrl(
    accountNumber: string,
    bankName: string,
    amount: number,
    orderCode: string,
  ): string {
    const params = new URLSearchParams({
      acc: accountNumber,
      bank: bankName,
      amount: String(amount),
      des: orderCode,
    });
    return `https://qr.sepay.vn/img?${params.toString()}`;
  }
}

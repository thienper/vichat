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
import { CreateOrderDto, BillingCycle, BILLING_CYCLE_MONTHS } from './dto/create-order.dto';
import { SepayWebhookDto } from './dto/sepay-webhook.dto';
import { applyPaidOrder } from '../../shared/helpers/apply-paid-order';
import { PackageFeaturesService } from '../package-features/package-features.service';
import { randomBytes } from 'crypto';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly packageFeatures: PackageFeaturesService,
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
   * Mỗi gói đi kèm đầy đủ các cột mới (slug, badge, discount, max channels, AI quota, …)
   * — admin có thể tinh chỉnh sau nhưng seed luôn đặt baseline hợp lý.
   */
  async ensureDefaultPackages(): Promise<void> {
    const PACKAGES = [
      {
        id: 1,
        name: 'Gói Miễn Phí',
        slug: 'free',
        description: 'Gói miễn phí cho người mới — đủ dùng các tính năng cơ bản.',
        sortOrder: 1,
        isActive: true,
        badge: 'none',
        priceMonthly: 0,
        discount6mPercent: 0,
        discount12mPercent: 0,
        maxZaloAccounts: 1,
        maxFacebookAccounts: 0,
        maxTelegramAccounts: 0,
        maxTiktokAccounts: 0,
        aiMonthlyQuota: 0,
        trialDurationDays: 0,
        maxStaff: 1,
        featureFlags: {
          // Core features (core: true trong registry → luôn bật, nhưng vẫn set tường minh)
          inbox: true,
          dashboard: true,
          channels: true,
          quickReplies: true,
          tags: true,
          customers: true,
          // Non-core features — gói free tắt các tính năng nâng cao
          ai: false,
          aiMessagesLimit: 0,
          antiban: 'none',
          broadcast: false,
          automation: false,
          businessHours: false,
          reminders: false,
          sla: false,
          taskAssignment: false,
          trash: false,
          crm: false,
          advancedStaff: false,
          products: false,
          inventory: false,
          scanDocument: false,
          contentStudio: false,
          watermark: false,
          googleBusiness: false,
          youtubeAuto: false,
          analytics: false,
        },
      },
      {
        id: 2,
        name: 'Gói PRO Doanh Nghiệp',
        slug: 'pro',
        description: 'Tối ưu cho đội bán hàng & CSKH đa kênh tăng trưởng doanh số.',
        sortOrder: 2,
        isActive: true,
        badge: 'recommended',
        priceMonthly: 2000,
        discount6mPercent: 10,
        discount12mPercent: 20,
        maxZaloAccounts: 5,
        maxFacebookAccounts: 2,
        maxTelegramAccounts: 1,
        maxTiktokAccounts: 0,
        aiMonthlyQuota: 5000,
        trialDurationDays: 14,
        maxStaff: -1,
        featureFlags: {
          // Core features
          inbox: true,
          dashboard: true,
          channels: true,
          quickReplies: true,
          tags: true,
          customers: true,
          // Non-core — Gói PRO bật đầy đủ tất cả tính năng
          ai: true,
          aiMessagesLimit: 5000,
          antiban: 'advanced',
          broadcast: true,
          automation: true,
          businessHours: true,
          reminders: true,
          sla: true,
          taskAssignment: true,
          trash: true,
          crm: true,
          advancedStaff: true,
          products: true,
          inventory: true,
          scanDocument: true,
          contentStudio: true,
          watermark: true,
          googleBusiness: true,
          youtubeAuto: true,
          analytics: true,
        },
      },
      {
        id: 3,
        name: 'Gói Doanh Nghiệp (Enterprise)',
        slug: 'enterprise',
        description: 'Không giới hạn kết nối + AI không giới hạn cho doanh nghiệp lớn.',
        sortOrder: 3,
        isActive: true,
        badge: 'saver',
        priceMonthly: 99000,
        discount6mPercent: 15,
        discount12mPercent: 30,
        maxZaloAccounts: -1,
        maxFacebookAccounts: -1,
        maxTelegramAccounts: -1,
        maxTiktokAccounts: -1,
        aiMonthlyQuota: -1,
        trialDurationDays: 0,
        maxStaff: -1,
        featureFlags: {
          // Core features
          inbox: true,
          dashboard: true,
          channels: true,
          quickReplies: true,
          tags: true,
          customers: true,
          // Non-core — Enterprise bật tất cả
          ai: true,
          aiMessagesLimit: -1,
          antiban: 'advanced',
          broadcast: true,
          automation: true,
          businessHours: true,
          reminders: true,
          sla: true,
          taskAssignment: true,
          trash: true,
          crm: true,
          advancedStaff: true,
          products: true,
          inventory: true,
          scanDocument: true,
          contentStudio: true,
          watermark: true,
          googleBusiness: true,
          youtubeAuto: true,
          analytics: true,
          custom: true,
        },
      },
    ] as const;

    for (const pkg of PACKAGES) {
      await this.prisma.package.upsert({
        where: { id: pkg.id },
        update: {
          name: pkg.name,
          slug: pkg.slug,
          description: pkg.description,
          sortOrder: pkg.sortOrder,
          isActive: pkg.isActive,
          badge: pkg.badge,
          priceMonthly: pkg.priceMonthly,
          discount6mPercent: pkg.discount6mPercent,
          discount12mPercent: pkg.discount12mPercent,
          maxZaloAccounts: pkg.maxZaloAccounts,
          maxFacebookAccounts: pkg.maxFacebookAccounts,
          maxTelegramAccounts: pkg.maxTelegramAccounts,
          maxTiktokAccounts: pkg.maxTiktokAccounts,
          aiMonthlyQuota: pkg.aiMonthlyQuota,
          trialDurationDays: (pkg as any).trialDurationDays ?? 0,
          maxStaff: pkg.maxStaff,
          featureFlags: pkg.featureFlags,
        },
        create: pkg,
      });
    }
    this.logger.log('Default subscription packages verified.');
  }

  // ── Public: Danh sách gói (cho landing + dashboard settings/payment) ──
  async getPackages() {
    return this.prisma.package.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        sortOrder: true,
        badge: true,
        priceMonthly: true,
        discount6mPercent: true,
        discount12mPercent: true,
        maxZaloAccounts: true,
        maxFacebookAccounts: true,
        maxTelegramAccounts: true,
        maxTiktokAccounts: true,
        aiMonthlyQuota: true,
        maxStaff: true,
        featureFlags: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { priceMonthly: 'asc' }],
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

    // 2. Resolve billingCycle (nếu có) sang số tháng + % discount tương ứng.
    //    Ưu tiên `billingCycle` hơn `months` (cũ) nếu cả hai đều có.
    let months: number;
    let discountPercent: number;
    if (dto.billingCycle) {
      months = BILLING_CYCLE_MONTHS[dto.billingCycle];
      discountPercent =
        dto.billingCycle === BillingCycle.HALF_YEARLY
          ? pkg.discount6mPercent
          : dto.billingCycle === BillingCycle.YEARLY
          ? pkg.discount12mPercent
          : 0;
    } else {
      months = Math.min(Math.max(dto.months || 1, 1), 3);
      discountPercent = 0;
    }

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

    // 6. Tính toán — amount = priceMonthly × months × (1 − discount%).
    //    Discount % đến từ cột discount6mPercent/discount12mPercent trên gói
    //    (admin set trong UI billing). Khi discount=0 → amount = priceMonthly × months
    //    (giữ behavior cũ, không phá backward-compat).
    const grossAmount = pkg.priceMonthly * months;
    const amount =
      discountPercent > 0
        ? Math.round(grossAmount * (1 - discountPercent / 100))
        : grossAmount;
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
    packageName: string;
    description: string;
    expiresAt: string;
    daysRemaining: number;
    monthlyPrice: number;
    status: string;
    packageId: number | null;
    hasUsedTrial: boolean;
    isForced?: boolean;
    forcedType?: string | null;
    forcedUntil?: string | null;
    originalPackageId?: number | null;
    originalPackageName?: string | null;
    originalPaidUntil?: string | null;
  }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { package: true, forcedPackage: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant không tồn tại');
    }

    const now = new Date();
    const paidUntil = tenant.paidUntil;
    const trialEndsAt = tenant.trialEndsAt;

    // ── Kiểm tra chế độ ÉP GÓI (Forced Package Override) ──
    const isForcedActive = Boolean(
      tenant.forcedUntil &&
      new Date(tenant.forcedUntil).getTime() > now.getTime() &&
      (tenant.forcedPackage || tenant.forcedType),
    );

    let effectivePkg = tenant.package;
    let status = 'free';
    let expiresAt = '';
    let daysRemaining = 0;

    if (isForcedActive) {
      const forcedUntil = new Date(tenant.forcedUntil!);
      expiresAt = forcedUntil.toLocaleDateString('vi-VN');
      daysRemaining = Math.max(
        1,
        Math.ceil((forcedUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
      );

      if (tenant.forcedType === 'trial') {
        status = 'trial';
        effectivePkg = await this.prisma.package.findFirst({
          where: { slug: 'pro', isActive: true },
        });
      } else if (tenant.forcedPackage) {
        effectivePkg = tenant.forcedPackage;
        status = effectivePkg.priceMonthly > 0 ? 'active' : 'free';
      } else if (tenant.forcedType) {
        effectivePkg = await this.prisma.package.findFirst({
          where: { slug: tenant.forcedType, isActive: true },
        });
        status = (effectivePkg?.priceMonthly ?? 0) > 0 ? 'active' : 'free';
      }
    } else {
      // Đánh giá bình thường theo gói gốc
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
    }

    const planDescriptions: Record<string, string> = {
      free: 'Trải nghiệm cá nhân',
      pro: 'Tối ưu cho đội bán hàng',
      enterprise: 'Doanh nghiệp quy mô lớn',
    };

    const planKey = effectivePkg?.slug || effectivePkg?.name || 'free';

    return {
      planName: planKey,
      packageName: effectivePkg?.name || 'Gói dịch vụ',
      description: effectivePkg?.description || planDescriptions[planKey] || 'Gói dịch vụ',
      expiresAt,
      daysRemaining,
      monthlyPrice: effectivePkg?.priceMonthly || 0,
      status,
      packageId: effectivePkg?.id ?? tenant.packageId,
      hasUsedTrial: tenant.hasUsedTrial,
      isForced: isForcedActive,
      forcedType: isForcedActive ? tenant.forcedType : null,
      forcedUntil: isForcedActive && tenant.forcedUntil ? tenant.forcedUntil.toISOString() : null,
      originalPackageId: tenant.packageId,
      originalPackageName: tenant.package?.name ?? null,
      originalPaidUntil: tenant.paidUntil ? tenant.paidUntil.toISOString() : null,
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

    // ── Confirm thanh toán: sử dụng transaction + shared helper ──
    try {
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

        // 2. Áp dụng side-effects (cộng dồn paidUntil + cap 90 ngày + Subscription +
        //    cancel pending siblings) qua helper dùng chung với admin manual confirm.
        await applyPaidOrder(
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
    } finally {
      // Luôn invalidate cache dù transaction commit hay rollback — đảm bảo
      // mọi instance Redis đều drop cache cho tenant này ngay khi webhook xử lý xong.
      this.packageFeatures.invalidateTenant(order.tenantId);
    }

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
      where: { slug: 'free', isActive: true },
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
      // Mỗi tenant vừa downgrade gói → xoá cache feature/quota.
      for (const t of expiredTenants) this.packageFeatures.invalidateTenant(t.id);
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

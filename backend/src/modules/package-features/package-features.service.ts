import { Injectable, Logger, ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import {
  QUOTAS,
  FEATURES,
  QuotaDefinition,
  FeatureDefinition,
  QuotaColumnKey,
  QuotaGroup,
  FeatureGroup,
  QUOTA_GROUP_LABELS,
  FEATURE_GROUP_LABELS,
  QUOTA_BY_KEY,
  FEATURE_BY_KEY,
} from './feature-registry';

/**
 * Cache chỉ snapshot field ít đổi (pkg metadata + flags + cols).
 * Count (channels, users, AI logs) đếm trực tiếp — không cache.
 */
interface CachedPackage {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  badge: string;
  priceMonthly: number;
  discount6mPercent: number;
  discount12mPercent: number;
  isExpired: boolean;
  paidUntil: string | null;
  featureFlags: Record<string, unknown>;
  cols: Record<QuotaColumnKey, number>;
  cachedAt: number;
}

const PACKAGE_TTL_MS = 60_000;

@Injectable()
export class PackageFeaturesService {
  private readonly logger = new Logger(PackageFeaturesService.name);

  /**
   * In-memory cache, TTL 60s, PER-PROCESS.
   * Multi-instance: instance đã mutate phải tự invalidate; instance khác
   * phải chờ TTL hết hoặc nhận request mới trigger refresh.
   */
  private readonly memoryCache = new Map<string, CachedPackage>();

  constructor(private readonly prisma: PrismaService) {}

  // ─── Cache layer ───────────────────────────────────────────────

  private readCacheEntry(tenantId: string): CachedPackage | null {
    const entry = this.memoryCache.get(tenantId);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt >= PACKAGE_TTL_MS) {
      this.memoryCache.delete(tenantId);
      return null;
    }
    return entry;
  }

  private writeCacheEntry(tenantId: string, entry: CachedPackage): void {
    this.memoryCache.set(tenantId, entry);
  }

  invalidateTenant(tenantId: string): void {
    this.memoryCache.delete(tenantId);
  }

  invalidateAll(): void {
    this.memoryCache.clear();
  }

  // ─── Read paths ─────────────────────────────────────────────────

  private async loadPackage(tenantId: string): Promise<CachedPackage | null> {
    const cached = this.readCacheEntry(tenantId);
    if (cached) return cached;

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { package: true, forcedPackage: true },
    });
    if (!tenant) return null;

    const now = Date.now();

    // ── Kiểm tra chế độ ÉP GÓI (Forced Package Override) ──
    const isForcedActive = Boolean(
      tenant.forcedUntil &&
      new Date(tenant.forcedUntil).getTime() > now &&
      (tenant.forcedPackage || tenant.forcedType),
    );

    let isTrial = false;
    let pkg = tenant.package;

    if (isForcedActive) {
      if (tenant.forcedType === 'trial') {
        isTrial = true;
        pkg = await this.prisma.package.findFirst({
          where: { slug: 'pro', isActive: true },
        });
      } else if (tenant.forcedPackage) {
        pkg = tenant.forcedPackage;
      } else if (tenant.forcedType) {
        pkg = await this.prisma.package.findFirst({
          where: { slug: tenant.forcedType, isActive: true },
        });
      }
    } else {
      // Đánh giá bình thường theo gói gốc
      isTrial = Boolean(
        tenant.trialEndsAt &&
        new Date(tenant.trialEndsAt).getTime() > now &&
        !tenant.hasUsedTrial,
      );

      // Trong thời gian dùng thử (Trial): tự động cấp quyền và quota của Gói PRO
      if (isTrial) {
        const proPkg = await this.prisma.package.findFirst({
          where: { slug: 'pro', isActive: true },
        });
        if (proPkg) {
          pkg = proPkg;
        }
      } else if (!pkg) {
        // Fallback về gói Free nếu tenant không có package hoặc packageId = null
        pkg = await this.prisma.package.findFirst({
          where: { slug: 'free', isActive: true },
        });
      }
    }

    if (!pkg) return null;

    const isPaidPackage = (pkg.priceMonthly ?? 0) > 0;

    // Trong thời gian ép gói hoặc trial không coi là expired.
    // Ngoài ra: nếu là gói trả phí mà paidUntil hết hạn hoặc null (đã dùng xong trial mà chưa trả tiền)
    const isExpired = !isForcedActive && !isTrial && (
      (isPaidPackage && tenant.paidUntil !== null && new Date(tenant.paidUntil).getTime() <= now) ||
      (isPaidPackage && tenant.paidUntil === null && tenant.hasUsedTrial)
    );

    let effectiveFlags = (pkg.featureFlags as Record<string, unknown>) ?? {};
    let effectiveCols: Record<QuotaColumnKey, number> = {
      maxStaff: pkg.maxStaff,
      maxZaloAccounts: pkg.maxZaloAccounts,
      maxFacebookAccounts: pkg.maxFacebookAccounts,
      maxTelegramAccounts: pkg.maxTelegramAccounts,
      maxTiktokAccounts: pkg.maxTiktokAccounts,
      aiMonthlyQuota: pkg.aiMonthlyQuota,
    };
    let effectiveMeta = {
      slug: pkg.slug,
      description: pkg.description,
      badge: pkg.badge,
      priceMonthly: pkg.priceMonthly,
      discount6mPercent: pkg.discount6mPercent,
      discount12mPercent: pkg.discount12mPercent,
    };

    // Hết hạn → fallback về gói Free để user vẫn dùng được ở mức tối thiểu.
    if (isExpired) {
      const freePkg = await this.prisma.package.findFirst({
        where: { priceMonthly: 0, isActive: true },
      });
      if (freePkg) {
        effectiveFlags = (freePkg.featureFlags as Record<string, unknown>) ?? {};
        effectiveCols = {
          maxStaff: freePkg.maxStaff,
          maxZaloAccounts: freePkg.maxZaloAccounts,
          maxFacebookAccounts: freePkg.maxFacebookAccounts,
          maxTelegramAccounts: freePkg.maxTelegramAccounts,
          maxTiktokAccounts: freePkg.maxTiktokAccounts,
          aiMonthlyQuota: freePkg.aiMonthlyQuota,
        };
        effectiveMeta = {
          slug: freePkg.slug,
          description: freePkg.description,
          badge: freePkg.badge,
          priceMonthly: freePkg.priceMonthly,
          discount6mPercent: freePkg.discount6mPercent,
          discount12mPercent: freePkg.discount12mPercent,
        };
      } else {
        effectiveFlags = {};
      }
    }

    const cachedPkg: CachedPackage = {
      id: pkg.id,
      name: isTrial && !tenant.paidUntil ? 'Gói Dùng Thử PRO' : pkg.name,
      ...effectiveMeta,
      isExpired,
      paidUntil: tenant.paidUntil ? tenant.paidUntil.toISOString() : null,
      featureFlags: effectiveFlags,
      cols: effectiveCols,
      cachedAt: Date.now(),
    };

    this.writeCacheEntry(tenantId, cachedPkg);
    return cachedPkg;
  }

  /** Trả `def.defaultValue` nếu tenant không có package. */
  async getQuotaValue(tenantId: string, key: QuotaColumnKey): Promise<number> {
    const pkg = await this.loadPackage(tenantId);
    if (!pkg) return QUOTA_BY_KEY[key]?.defaultValue ?? 0;
    return pkg.cols[key];
  }

  async getFeatureFlag(
    tenantId: string,
    key: string,
  ): Promise<boolean | string | null> {
    const pkg = await this.loadPackage(tenantId);
    if (!pkg) return null;
    return (pkg.featureFlags[key] as boolean | string | undefined) ?? null;
  }

  async getQuotaUsage(
    tenantId: string,
    key: QuotaColumnKey,
  ): Promise<{ current: number; max: number; unlimited: boolean; remaining: number; percent: number }> {
    const def = QUOTA_BY_KEY[key];
    if (!def) {
      throw new InternalServerErrorException(`Quota "${key}" không tồn tại trong registry`);
    }
    const max = await this.getQuotaValue(tenantId, key);
    const unlimited = max === def.unlimitedValue;
    const current = await this.countQuotaUsage(tenantId, key);
    const remaining = unlimited ? Number.POSITIVE_INFINITY : Math.max(0, max - current);
    const percent =
      unlimited || max <= 0 ? 0 : Math.min(100, Math.round((current / max) * 100));
    return { current, max, unlimited, remaining, percent };
  }

  /** Đếm usage theo `def.channelPlatforms` cho platform quotas; còn lại hard-code. */
  protected async countQuotaUsage(tenantId: string, key: QuotaColumnKey): Promise<number> {
    const def = QUOTA_BY_KEY[key];
    if (!def) return 0;

    if (def.channelPlatforms && def.channelPlatforms.length > 0) {
      return this.prisma.channel.count({
        where: { tenantId, platform: { in: [...def.channelPlatforms] } },
      });
    }

    switch (key) {
      case 'maxStaff':
        return this.prisma.user.count({ where: { tenantId, isActive: true } });
      case 'aiMonthlyQuota': {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        try {
          // @ts-expect-error — model có thể thiếu nếu AI module chưa migrate
          return await this.prisma.aiUsageLog.count({
            where: { tenantId, createdAt: { gte: startOfMonth } },
          });
        } catch (err) {
          // Log để dev phát hiện model đổi tên; fallback 0 để không crash.
          this.logger.warn(
            `countQuotaUsage('aiMonthlyQuota') failed: ${(err as Error).message}`,
          );
          return 0;
        }
      }
      default:
        return 0;
    }
  }

  // ─── Assert paths ───────────────────────────────────────────────

  /**
   * Throw 403 khi vượt quota. Phân biệt 2 case để FE render đúng UX:
   *   - max=0  → feature không có trong gói → upsell modal.
   *   - max>0  → đạt giới hạn → cảnh báo + nâng cấp.
   */
  async assertQuota(
    tenantId: string,
    key: QuotaColumnKey,
    additionalCount = 1,
  ): Promise<Awaited<ReturnType<PackageFeaturesService['getQuotaUsage']>>> {
    const usage = await this.getQuotaUsage(tenantId, key);
    if (usage.unlimited) return usage;
    const def = QUOTA_BY_KEY[key];
    if (usage.current + additionalCount > usage.max) {
      const isDisabledByQuota = usage.max === 0;
      throw new ForbiddenException({
        code: isDisabledByQuota ? 'PACKAGE_FEATURE_LOCKED_BY_QUOTA' : 'PACKAGE_QUOTA_EXCEEDED',
        message: isDisabledByQuota
          ? `Tính năng "${def?.label ?? key}" không có trong gói cước hiện tại. Vui lòng nâng cấp gói để sử dụng.`
          : `Doanh nghiệp đã đạt giới hạn "${def?.label ?? key}" của gói cước (${usage.max}). Vui lòng nâng cấp gói để tiếp tục.`,
        quota: { key, ...usage },
      });
    }
    return usage;
  }

  /**
   * Throw khi feature tắt. Level feature: coi như "ON" khi value khác defaultValue
   * (vd. antiban='none' = tắt; 'basic'/'advanced' = bật).
   */
  async assertFeature(tenantId: string, key: string): Promise<void> {
    const def = FEATURE_BY_KEY[key];
    if (!def) {
      throw new InternalServerErrorException(`Feature "${key}" không tồn tại trong registry`);
    }
    const pkg = await this.loadPackage(tenantId);
    const raw = pkg?.featureFlags[key];
    const enabled =
      def.type === 'boolean'
        ? Boolean(raw)
        : String(raw ?? '') !== String(def.defaultValue);
    if (!enabled) {
      const isExpired = pkg?.isExpired;
      throw new ForbiddenException({
        code: isExpired ? 'PACKAGE_SUBSCRIPTION_EXPIRED' : 'PACKAGE_FEATURE_LOCKED',
        message: isExpired
          ? `Gói cước của bạn đã hết hạn. Vui lòng gia hạn để tiếp tục sử dụng tính năng "${def.label}".`
          : `Tính năng "${def.label}" yêu cầu nâng cấp gói cước cao hơn để sử dụng.`,
        feature: { key, label: def.label },
      });
    }
  }

  /** Soft-check cho UI gate. */
  async isFeatureEnabled(tenantId: string, key: string): Promise<boolean> {
    try {
      await this.assertFeature(tenantId, key);
      return true;
    } catch {
      return false;
    }
  }

  // ─── Admin paths ────────────────────────────────────────────────

  /** Dùng cho SHOP FE (`/tenant/me/features`). */
  async getTenantPackageResolved(tenantId: string): Promise<{
    package: {
      id: number;
      name: string;
      slug: string | null;
      description: string | null;
      badge: string;
      priceMonthly: number;
      discount6mPercent: number;
      discount12mPercent: number;
    };
    featureFlags: Record<string, unknown>;
    quotas: Record<string, number>;
  }> {
    const cached = await this.loadPackage(tenantId);
    if (!cached) {
      return {
        package: {
          id: 0,
          name: 'Chưa đăng ký',
          slug: null,
          description: 'Bạn chưa đăng ký gói cước nào. Vui lòng liên hệ Admin.',
          badge: 'none',
          priceMonthly: 0,
          discount6mPercent: 0,
          discount12mPercent: 0,
        },
        featureFlags: {},
        quotas: {
          maxStaff: 0,
          maxZaloAccounts: 0,
          maxFacebookAccounts: 0,
          maxTelegramAccounts: 0,
          maxTiktokAccounts: 0,
          aiMonthlyQuota: 0,
        },
      };
    }

    return {
      package: {
        id: cached.id,
        name: cached.name,
        slug: cached.slug,
        description: cached.description,
        badge: cached.badge,
        priceMonthly: cached.priceMonthly,
        discount6mPercent: cached.discount6mPercent,
        discount12mPercent: cached.discount12mPercent,
      },
      featureFlags: cached.featureFlags,
      quotas: cached.cols,
    };
  }

  /** Metadata registry để FE render form động. */
  listRegistry(): {
    quotas: Array<QuotaDefinition & { groupLabel: string }>;
    features: Array<FeatureDefinition & { groupLabel: string }>;
    quotaGroups: Array<{ key: QuotaGroup; label: string }>;
    featureGroups: Array<{ key: FeatureGroup; label: string }>;
  } {
    return {
      quotas: QUOTAS.map((q) => ({ ...q, groupLabel: QUOTA_GROUP_LABELS[q.group] })),
      features: FEATURES.map((f) => ({ ...f, groupLabel: FEATURE_GROUP_LABELS[f.group] })),
      quotaGroups: (Object.entries(QUOTA_GROUP_LABELS) as Array<[QuotaGroup, string]>).map(
        ([key, label]) => ({ key, label }),
      ),
      featureGroups: (Object.entries(FEATURE_GROUP_LABELS) as Array<[FeatureGroup, string]>).map(
        ([key, label]) => ({ key, label }),
      ),
    };
  }
}

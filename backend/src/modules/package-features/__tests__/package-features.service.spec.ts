import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { PackageFeaturesService } from '../package-features.service';
import { PrismaService } from '../../../infra/prisma.service';
import { QUOTAS, FEATURES } from '../feature-registry';

/**
 * Test contract của registry — mục tiêu là "khóa cứng" các quy tắc sau để khi
 * dev thêm entry mới, họ buộc phải đáp ứng:
 *   1. Mỗi quota key phải có defaultValue + unlimitedValue + min hợp lệ.
 *   2. Mỗi feature phải có defaultValue khớp với type.
 *   3. assertFeature / assertQuota throw đúng shape 403.
 *   4. Cache invalidateAll hoạt động.
 */
describe('PackageFeaturesService (registry + enforcement)', () => {
  let service: PackageFeaturesService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      tenant: { findUnique: jest.fn() },
      package: { findFirst: jest.fn() },
      user: { count: jest.fn().mockResolvedValue(0) },
      channel: { count: jest.fn().mockResolvedValue(0) },
      // AiUsageLog có thể không tồn tại → trả về 0 gracefully
      aiUsageLog: { count: jest.fn().mockResolvedValue(0) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PackageFeaturesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PackageFeaturesService>(PackageFeaturesService);
  });

  // ═══ Registry shape ═══════════════════════════════════════════════

  it('every quota has defaultValue/unlimitedValue/min + non-empty label', () => {
    for (const q of QUOTAS) {
      expect(q.key).toBeTruthy();
      expect(q.label.trim().length).toBeGreaterThan(0);
      expect(q.description.trim().length).toBeGreaterThan(0);
      expect(typeof q.defaultValue).toBe('number');
      expect(typeof q.unlimitedValue).toBe('number');
      expect(q.min).toBeLessThanOrEqual(q.defaultValue);
      // unlimitedValue nên nằm ngoài range thường (vd. -1)
      expect(q.unlimitedValue).toBeLessThan(q.defaultValue);
    }
  });

  it('every feature has matching defaultValue type', () => {
    for (const f of FEATURES) {
      expect(f.key).toBeTruthy();
      expect(f.label.trim().length).toBeGreaterThan(0);
      if (f.type === 'boolean') {
        expect(typeof f.defaultValue).toBe('boolean');
      } else {
        expect(typeof f.defaultValue).toBe('string');
        expect(f.levels?.length ?? 0).toBeGreaterThan(0);
        // Mỗi level phải có value + label
        for (const lv of f.levels ?? []) {
          expect(lv.value).toBeTruthy();
          expect(lv.label.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('registry keys are unique', () => {
    const quotaKeys = QUOTAS.map((q) => q.key);
    expect(new Set(quotaKeys).size).toBe(quotaKeys.length);
    const featureKeys = FEATURES.map((f) => f.key);
    expect(new Set(featureKeys).size).toBe(featureKeys.length);
  });

  // ═══ listRegistry (FE dùng để render form) ═══════════════════════

  it('listRegistry trả đầy đủ metadata cho FE render động', () => {
    const reg = service.listRegistry();
    expect(reg.quotas.length).toBe(QUOTAS.length);
    expect(reg.features.length).toBe(FEATURES.length);
    expect(reg.quotaGroups.length).toBeGreaterThan(0);
    expect(reg.featureGroups.length).toBeGreaterThan(0);
    // Mỗi entry phải có groupLabel (i18n VN)
    for (const q of reg.quotas) expect(q.groupLabel.length).toBeGreaterThan(0);
    for (const f of reg.features) expect(f.groupLabel.length).toBeGreaterThan(0);
  });

  // ═══ assertFeature ═══════════════════════════════════════════════

  describe('assertFeature', () => {
    it('throw 403 PACKAGE_FEATURE_DISABLED khi flag = false', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 1,
          name: 'free',
          featureFlags: { broadcast: false },
          maxStaff: 1,
          maxZaloAccounts: 1,
          maxFacebookAccounts: 0,
          maxTelegramAccounts: 0,
          maxTiktokAccounts: 0,
          aiMonthlyQuota: 100,
        },
      });
      await expect(service.assertFeature('t1', 'broadcast')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('resolve khi flag = true', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 1,
          name: 'pro',
          featureFlags: { broadcast: true },
          maxStaff: 5,
          maxZaloAccounts: 5,
          maxFacebookAccounts: 5,
          maxTelegramAccounts: 5,
          maxTiktokAccounts: 5,
          aiMonthlyQuota: 5000,
        },
      });
      await expect(service.assertFeature('t1', 'broadcast')).resolves.toBeUndefined();
    });

    it('throw khi feature key không tồn tại trong registry (fail-fast)', async () => {
      await expect(service.assertFeature('t1', 'nonexistent-flag')).rejects.toThrow(
        /không tồn tại trong registry/,
      );
    });

    it('level feature: throw khi level = defaultValue (vd. antiban = "none")', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 1,
          name: 'free',
          featureFlags: { antiban: 'none' },
          maxStaff: 1,
          maxZaloAccounts: 1,
          maxFacebookAccounts: 0,
          maxTelegramAccounts: 0,
          maxTiktokAccounts: 0,
          aiMonthlyQuota: 100,
        },
      });
      // antiban default là 'none', set 'none' coi như tắt
      await expect(service.assertFeature('t1', 'antiban')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  // ═══ assertQuota ═══════════════════════════════════════════════

  describe('assertQuota', () => {
    it('throw 403 PACKAGE_QUOTA_EXCEEDED khi vượt max', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 1,
          name: 'starter',
          featureFlags: {},
          maxStaff: 2,
          maxZaloAccounts: 1,
          maxFacebookAccounts: 0,
          maxTelegramAccounts: 0,
          maxTiktokAccounts: 0,
          aiMonthlyQuota: 100,
        },
      });
      prisma.user.count.mockResolvedValue(2); // current = max
      await expect(service.assertQuota('t1', 'maxStaff', 1)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('resolve khi unlimited (-1)', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 3,
          name: 'enterprise',
          featureFlags: {},
          maxStaff: -1,
          maxZaloAccounts: -1,
          maxFacebookAccounts: -1,
          maxTelegramAccounts: -1,
          maxTiktokAccounts: -1,
          aiMonthlyQuota: -1,
        },
      });
      prisma.user.count.mockResolvedValue(100); // current rất lớn nhưng OK
      await expect(service.assertQuota('t1', 'maxStaff', 1)).resolves.toBeDefined();
    });

    it('resolve khi current + additional ≤ max', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 2,
          name: 'pro',
          featureFlags: {},
          maxStaff: 5,
          maxZaloAccounts: 5,
          maxFacebookAccounts: 5,
          maxTelegramAccounts: 5,
          maxTiktokAccounts: 5,
          aiMonthlyQuota: 5000,
        },
      });
      prisma.user.count.mockResolvedValue(3);
      await expect(service.assertQuota('t1', 'maxStaff', 1)).resolves.toBeDefined();
    });

    it('đếm channel theo channelPlatforms (maxZaloAccounts)', async () => {
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        package: {
          id: 2,
          name: 'pro',
          featureFlags: {},
          maxStaff: 5,
          maxZaloAccounts: 2,
          maxFacebookAccounts: 5,
          maxTelegramAccounts: 5,
          maxTiktokAccounts: 5,
          aiMonthlyQuota: 5000,
        },
      });
      prisma.channel.count.mockResolvedValue(3); // > max=2
      await expect(service.assertQuota('t1', 'maxZaloAccounts', 1)).rejects.toThrow(
        /maxZaloAccounts|Số tài khoản Zalo/,
      );
      // Verify prisma.channel.count được gọi với platform IN ['zalo']
      expect(prisma.channel.count).toHaveBeenCalledWith({
        where: { tenantId: 't1', platform: { in: ['zalo'] } },
      });
    });
  });

  // ═══ Cache invalidation ═══════════════════════════════════════════

  it('invalidateAll() xoá cache sau khi admin update package', async () => {
    prisma.tenant.findUnique.mockResolvedValue({
      id: 't1',
      package: {
        id: 1,
        name: 'free',
        featureFlags: { ai: false },
        maxStaff: 1,
        maxZaloAccounts: 1,
        maxFacebookAccounts: 0,
        maxTelegramAccounts: 0,
        maxTiktokAccounts: 0,
        aiMonthlyQuota: 100,
      },
    });
    // Cache lần đầu
    await service.getFeatureFlag('t1', 'ai');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(1);

    // Cache lần 2 → không gọi DB
    await service.getFeatureFlag('t1', 'ai');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(1);

    // Sau invalidateAll → gọi DB lại
    service.invalidateAll();
    await service.getFeatureFlag('t1', 'ai');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(2);
  });

  it('invalidateTenant() chỉ xoá cache của 1 tenant', async () => {
    prisma.tenant.findUnique.mockResolvedValue({
      id: 't1',
      package: {
        id: 1,
        name: 'free',
        featureFlags: {},
        maxStaff: 1,
        maxZaloAccounts: 1,
        maxFacebookAccounts: 0,
        maxTelegramAccounts: 0,
        maxTiktokAccounts: 0,
        aiMonthlyQuota: 100,
      },
    });
    await service.getQuotaValue('t1', 'maxStaff');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(1);

    service.invalidateTenant('t1');
    await service.getQuotaValue('t1', 'maxStaff');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(2);

    // Tenant khác không bị ảnh hưởng
    service.invalidateTenant('t2');
    await service.getQuotaValue('t1', 'maxStaff');
    expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(2);
  });

  // ═══ Trial PRO resolution & fallback ═══════════════════════════════

  describe('Trial PRO Resolution', () => {
    const mockProPkg = {
      id: 2,
      name: 'Gói PRO Doanh Nghiệp',
      slug: 'pro',
      description: 'PRO plan description',
      badge: 'recommended',
      priceMonthly: 2000,
      discount6mPercent: 10,
      discount12mPercent: 20,
      featureFlags: { broadcast: true, ai: true, reminders: true },
      maxStaff: 5,
      maxZaloAccounts: 5,
      maxFacebookAccounts: 2,
      maxTelegramAccounts: 1,
      maxTiktokAccounts: 0,
      aiMonthlyQuota: 5000,
    };

    const mockFreePkg = {
      id: 1,
      name: 'Dùng thử',
      slug: 'free',
      description: 'Free plan description',
      badge: 'none',
      priceMonthly: 0,
      discount6mPercent: 0,
      discount12mPercent: 0,
      featureFlags: { broadcast: false, ai: true, reminders: false },
      maxStaff: 1,
      maxZaloAccounts: 1,
      maxFacebookAccounts: 0,
      maxTelegramAccounts: 0,
      maxTiktokAccounts: 0,
      aiMonthlyQuota: 100,
    };

    it('tự động cấp toàn bộ tính năng gói PRO khi tenant đang trong thời hạn trial', async () => {
      const futureTrial = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't-trial',
        packageId: null,
        package: null,
        paidUntil: null,
        trialEndsAt: futureTrial,
        hasUsedTrial: false,
      });
      prisma.package.findFirst.mockResolvedValue(mockProPkg);

      // Feature broadcast (chỉ PRO có) phải được bật
      await expect(service.assertFeature('t-trial', 'broadcast')).resolves.toBeUndefined();

      // Quota maxZaloAccounts phải là quota của gói PRO (5)
      const maxZalo = await service.getQuotaValue('t-trial', 'maxZaloAccounts');
      expect(maxZalo).toBe(5);

      // Tên gói trả về qua getTenantPackageResolved là 'Gói Dùng Thử PRO'
      const resolved = await service.getTenantPackageResolved('t-trial');
      expect(resolved.package.name).toBe('Gói Dùng Thử PRO');
      expect(resolved.featureFlags.broadcast).toBe(true);
      expect(resolved.featureFlags.reminders).toBe(true);
    });

    it('fallback về gói Free khi trial đã hết hạn và chưa mua gói', async () => {
      const pastTrial = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't-expired',
        packageId: null,
        package: null,
        paidUntil: null,
        trialEndsAt: pastTrial,
        hasUsedTrial: true,
      });
      prisma.package.findFirst.mockResolvedValue(mockFreePkg);

      // Feature broadcast phải bị chặn (throw 403)
      await expect(service.assertFeature('t-expired', 'broadcast')).rejects.toThrow(
        ForbiddenException,
      );

      const maxZalo = await service.getQuotaValue('t-expired', 'maxZaloAccounts');
      expect(maxZalo).toBe(1);
    });

    it('ép gói PRO cho tenant có gói gốc Free trong thời hạn ép gói', async () => {
      const futureForcedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't-forced-pro',
        packageId: 1,
        package: mockFreePkg,
        paidUntil: null,
        trialEndsAt: null,
        hasUsedTrial: true,
        forcedPackageId: 2,
        forcedPackage: mockProPkg,
        forcedType: 'pro',
        forcedUntil: futureForcedUntil,
      });

      // Dù gói gốc là Free, nhưng do đang bị ép gói PRO nên broadcast phải được mở
      await expect(service.assertFeature('t-forced-pro', 'broadcast')).resolves.toBeUndefined();
      const maxZalo = await service.getQuotaValue('t-forced-pro', 'maxZaloAccounts');
      expect(maxZalo).toBe(5);
    });

    it('ép gói FREE cho tenant có gói gốc PRO trong thời hạn ép gói', async () => {
      const futureForcedUntil = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
      const futurePaidUntil = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't-forced-free',
        packageId: 2,
        package: mockProPkg,
        paidUntil: futurePaidUntil,
        trialEndsAt: null,
        hasUsedTrial: true,
        forcedPackageId: 1,
        forcedPackage: mockFreePkg,
        forcedType: 'free',
        forcedUntil: futureForcedUntil,
      });

      // Bị ép sang FREE nên broadcast phải bị chặn dù đã mua PRO
      await expect(service.assertFeature('t-forced-free', 'broadcast')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('tự động hoàn trả về gói gốc đã mua khi thời hạn ép gói kết thúc', async () => {
      const pastForcedUntil = new Date(Date.now() - 1000);
      const futurePaidUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      prisma.tenant.findUnique.mockResolvedValue({
        id: 't-forced-expired',
        packageId: 2,
        package: mockProPkg,
        paidUntil: futurePaidUntil,
        trialEndsAt: null,
        hasUsedTrial: true,
        forcedPackageId: 1,
        forcedPackage: mockFreePkg,
        forcedType: 'free',
        forcedUntil: pastForcedUntil,
      });

      // Thời hạn ép đã hết -> Trả về gói gốc PRO đã mua
      await expect(service.assertFeature('t-forced-expired', 'broadcast')).resolves.toBeUndefined();
      const maxZalo = await service.getQuotaValue('t-forced-expired', 'maxZaloAccounts');
      expect(maxZalo).toBe(5);
    });
  });
});
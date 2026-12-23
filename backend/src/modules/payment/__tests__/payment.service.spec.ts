import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentService } from '../payment.service';
import { PrismaService } from '../../../infra/prisma.service';
import { PackageFeaturesService } from '../../package-features/package-features.service';

describe('PaymentService (Subscription & Upgrade Flow)', () => {
  let service: PaymentService;

  const mockPrismaService: any = {
    package: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    tenant: {
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    paymentOrder: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    subscription: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    user: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((callback) => {
      // Helper `applyPaidOrder` cần `tenant.update` trả về object có id/paidUntil.
      // Ghi đè `tenant.update` để chia sẻ cùng jest.fn với mock ngoài (test assert
      // trên mockPrismaService.tenant.update).
      mockPrismaService.tenant.update.mockImplementation(({ data }: any) => ({
        id: 'tenant-x',
        paidUntil: data?.paidUntil ?? null,
        packageId: data?.packageId ?? null,
      }));
      return callback(mockPrismaService);
    }),
  };

  const mockConfigService: any = {
    get: jest.fn((key: string) => {
      if (key === 'SEPAY_ORDER_PREFIX') return 'VC';
      if (key === 'SEPAY_ORDER_EXPIRY_MINUTES') return '15';
      if (key === 'SEPAY_BANK_ACCOUNT') return '0123456789';
      if (key === 'SEPAY_BANK_NAME') return 'MBBank';
      if (key === 'SEPAY_BANK_ACCOUNT_NAME') return 'VICHAT SAAS';
      return null;
    }),
  };

  // PackageFeaturesService là global module — test chỉ cần stub no-op.
  const mockPackageFeatures: any = {
    invalidateTenant: jest.fn(),
    invalidateAll: jest.fn(),
    assertQuota: jest.fn().mockResolvedValue(undefined),
    assertFeature: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: PackageFeaturesService, useValue: mockPackageFeatures },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
    jest.clearAllMocks();
  });

  describe('ensureDefaultPackages', () => {
    it('upserts standard packages (free, pro, enterprise)', async () => {
      mockPrismaService.package.upsert.mockResolvedValue({});

      await service.ensureDefaultPackages();

      expect(mockPrismaService.package.upsert).toHaveBeenCalledTimes(3);
      expect(mockPrismaService.package.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 2 },
          create: expect.objectContaining({
            slug: 'pro',
            name: 'Gói PRO Doanh Nghiệp',
            priceMonthly: 2000,
            isActive: true,
            badge: 'recommended',
          }),
        }),
      );
    });
  });

  describe('getPackages', () => {
    it('returns active packages ordered by sortOrder then price asc', async () => {
      const mockPkgs = [
        { id: 1, name: 'free', priceMonthly: 0, maxZaloAccounts: 1, maxStaff: 1, featureFlags: {} },
        { id: 2, name: 'pro', priceMonthly: 2000, maxZaloAccounts: 5, maxStaff: -1, featureFlags: {} },
      ];
      mockPrismaService.package.findMany.mockResolvedValue(mockPkgs);

      const result = await service.getPackages();

      expect(result).toEqual(mockPkgs);
      expect(mockPrismaService.package.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: true },
          select: expect.objectContaining({
            slug: true,
            description: true,
            badge: true,
            discount6mPercent: true,
            discount12mPercent: true,
            maxFacebookAccounts: true,
            maxTelegramAccounts: true,
            maxTiktokAccounts: true,
            aiMonthlyQuota: true,
          }),
          orderBy: expect.arrayContaining([
            expect.objectContaining({ sortOrder: 'asc' }),
            expect.objectContaining({ priceMonthly: 'asc' }),
          ]),
        }),
      );
    });
  });

  describe('createOrder (Upgrade during Trial)', () => {
    it('allows a trial tenant to create an order for pro package', async () => {
      const proPkg = { id: 2, name: 'pro', priceMonthly: 2000 };
      mockPrismaService.package.findUnique.mockResolvedValue(proPkg);

      // Tenant is in trial with 14 days left
      const now = new Date();
      const trialEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        id: 'tenant-trial-1',
        paidUntil: null,
        trialEndsAt,
        hasUsedTrial: false,
      });

      mockPrismaService.paymentOrder.findFirst.mockResolvedValue(null);
      mockPrismaService.paymentOrder.create.mockImplementation(({ data }: any) => ({
        id: 'order-1',
        ...data,
      }));

      const result = await service.createOrder('user-1', 'tenant-trial-1', {
        packageId: 2,
        months: 2,
        type: 'upgrade',
      });

      expect(result.amount).toBe(4000);
      expect(result.orderCode).toMatch(/^VC[A-F0-9]{8}$/);
      expect(mockPrismaService.paymentOrder.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 'tenant-trial-1',
          packageId: 2,
          months: 2,
          amount: 4000,
          type: 'upgrade',
        }),
      });
    });

    it('tính giá backend cho 3/6/12 tháng (áp discount từ gói)', async () => {
      for (const [months, expected] of [
        [3, 6000],
        [6, 10800], // 12000 * (1 - 10%)
        [12, 19200], // 24000 * (1 - 20%)
      ]) {
        mockPrismaService.package.findUnique.mockResolvedValue({
          id: 2, name: 'pro', priceMonthly: 2000, discount6mPercent: 10, discount12mPercent: 20,
        });
        // Còn 80 ngày vẫn được mua tiếp (không còn trần 90 ngày)
        mockPrismaService.tenant.findUnique.mockResolvedValue({
          id: 'tenant-active-1',
          paidUntil: new Date(Date.now() + 80 * 24 * 60 * 60 * 1000),
          trialEndsAt: null,
          hasUsedTrial: true,
        });
        mockPrismaService.paymentOrder.findFirst.mockResolvedValue(null);
        mockPrismaService.paymentOrder.create.mockImplementation(({ data }: any) => ({ id: 'o', ...data }));

        const result = await service.createOrder('user-1', 'tenant-active-1', { packageId: 2, months, type: 'renew' });
        expect(result.amount).toBe(expected);
      }
    });

    it('rejects when there is an active pending order', async () => {
      mockPrismaService.package.findUnique.mockResolvedValue({ id: 2, priceMonthly: 2000 });
      mockPrismaService.tenant.findUnique.mockResolvedValue({ id: 'tenant-1' });
      mockPrismaService.paymentOrder.findFirst.mockResolvedValue({
        id: 'order-pending',
        orderCode: 'VC12345678',
        amount: 2000,
      });

      await expect(
        service.createOrder('user-1', 'tenant-1', { packageId: 2, months: 1 }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('getSubscription', () => {
    it('returns status "trial" when within trial duration and has not used trial', async () => {
      const now = new Date();
      const trialEndsAt = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        id: 'tenant-1',
        packageId: null,
        package: null,
        paidUntil: null,
        trialEndsAt,
        hasUsedTrial: false,
      });

      const sub = await service.getSubscription('tenant-1');

      expect(sub.status).toBe('trial');
      expect(sub.daysRemaining).toBe(10);
      expect(sub.planName).toBe('free');
    });

    it('returns status "active" when paidUntil is in future', async () => {
      const now = new Date();
      const paidUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      mockPrismaService.tenant.findUnique.mockResolvedValue({
        id: 'tenant-1',
        packageId: 2,
        package: { id: 2, name: 'pro', priceMonthly: 2000 },
        paidUntil,
        trialEndsAt: null,
        hasUsedTrial: true,
      });

      const sub = await service.getSubscription('tenant-1');

      expect(sub.status).toBe('active');
      expect(sub.planName).toBe('pro');
      expect(sub.daysRemaining).toBe(30);
    });
  });

  describe('handleSepayWebhook (Trial Upgrade Confirmation)', () => {
    it('successfully processes payment and accumulates remaining trial days', async () => {
      const order = {
        id: 'order-1',
        orderCode: 'VCTEST1234',
        tenantId: 'tenant-trial-1',
        packageId: 2,
        months: 1,
        amount: 2000,
        status: 'pending',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      };

      mockPrismaService.paymentOrder.findFirst.mockResolvedValue(null);
      mockPrismaService.paymentOrder.findUnique.mockResolvedValue(order);

      const now = new Date();
      const trialEndsAt = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000);
      mockPrismaService.tenant.findUnique.mockResolvedValue({
        id: 'tenant-trial-1',
        paidUntil: null,
        trialEndsAt,
        hasUsedTrial: false,
      });

      const webhookPayload: any = {
        id: 12345,
        gateway: 'MBBank',
        transactionDate: new Date().toISOString(),
        accountNumber: '0123456789',
        code: 'VCTEST1234',
        content: 'VCTEST1234 thanh toan',
        transferType: 'in',
        transferAmount: 2000,
        referenceCode: 'REF123456',
      };

      const result = await service.handleSepayWebhook(webhookPayload);

      expect(result.success).toBe(true);
      expect(mockPrismaService.paymentOrder.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'order-1' },
          data: expect.objectContaining({ status: 'paid' }),
        }),
      );
      expect(mockPrismaService.tenant.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'tenant-trial-1' },
          data: expect.objectContaining({
            packageId: 2,
            hasUsedTrial: true,
          }),
        }),
      );
    });
  });
});

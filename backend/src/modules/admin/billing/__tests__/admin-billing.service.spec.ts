import { Test, TestingModule } from '@nestjs/testing';
import { AdminBillingService } from '../admin-billing.service';
import { PrismaService } from '../../../../infra/prisma.service';
import { AdminAuditLogService } from '../../audit-log/admin-audit-log.service';
import { MailerService } from '../../../../infra/mailer.service';
import { AdminNotificationService } from '../../notification/admin-notification.service';
import { PackageFeaturesService } from '../../../package-features/package-features.service';

describe('AdminBillingService - getStats', () => {
  let service: AdminBillingService;

  const mockPrisma = {
    paymentOrder: {
      aggregate: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    package: {
      findUnique: jest.fn(),
    },
  };

  const mockAuditLog = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  const mockMailer = {
    sendMail: jest.fn().mockResolvedValue(undefined),
  };

  const mockAdminNotification = {
    createNotification: jest.fn().mockResolvedValue(undefined),
  };

  const mockPackageFeatures = {
    getAllFeatures: jest.fn().mockReturnValue([]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBillingService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
        { provide: MailerService, useValue: mockMailer },
        { provide: AdminNotificationService, useValue: mockAdminNotification },
        { provide: PackageFeaturesService, useValue: mockPackageFeatures },
      ],
    }).compile();

    service = module.get<AdminBillingService>(AdminBillingService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all-time stats by default when no period is specified', async () => {
    mockPrisma.paymentOrder.aggregate.mockResolvedValue({
      _sum: { amount: 4000 },
    });
    mockPrisma.paymentOrder.count
      .mockResolvedValueOnce(2) // paidCount
      .mockResolvedValueOnce(1) // pendingCount
      .mockResolvedValueOnce(3); // totalOrdersCount

    mockPrisma.paymentOrder.groupBy.mockResolvedValue([
      { packageId: 10, _sum: { amount: 4000 } },
    ]);

    mockPrisma.package.findUnique.mockResolvedValue({
      id: 10,
      name: 'Gói PRO Doanh Nghiệp',
      slug: 'pro',
    });

    const result = await service.getStats();

    expect(result.period).toBe('all');
    expect(result.periodLabel).toBe('Toàn thời gian');
    expect(result.revenue).toBe(4000);
    expect(result.revenueThisMonth).toBe(4000);
    expect(result.paidOrdersCount).toBe(2);
    expect(result.pendingOrdersCount).toBe(1);
    expect(result.totalOrdersCount).toBe(3);
    expect(result.bestSellerPackage).toEqual({
      id: 10,
      name: 'Gói PRO Doanh Nghiệp',
      slug: 'pro',
      revenue: 4000,
    });

    // Check that paidWhere does not have paidAt filter for 'all'
    expect(mockPrisma.paymentOrder.aggregate).toHaveBeenCalledWith({
      _sum: { amount: true },
      where: { status: 'paid' },
    });
  });

  it('should filter by this_month when specified', async () => {
    mockPrisma.paymentOrder.aggregate.mockResolvedValue({
      _sum: { amount: 0 },
    });
    mockPrisma.paymentOrder.count
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);

    mockPrisma.paymentOrder.groupBy.mockResolvedValue([]);

    const result = await service.getStats({ period: 'this_month' });

    expect(result.period).toBe('this_month');
    expect(result.periodLabel).toContain('Tháng');
    expect(result.revenue).toBe(0);
    expect(result.bestSellerPackage).toBeNull();

    // Verify paidWhere includes paidAt gte
    const aggregateCall = mockPrisma.paymentOrder.aggregate.mock.calls[0][0];
    expect(aggregateCall.where.status).toBe('paid');
    expect(aggregateCall.where.paidAt.gte).toBeInstanceOf(Date);
  });

  it('should filter by custom date range', async () => {
    mockPrisma.paymentOrder.aggregate.mockResolvedValue({
      _sum: { amount: 8000 },
    });
    mockPrisma.paymentOrder.count
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(4);

    mockPrisma.paymentOrder.groupBy.mockResolvedValue([]);

    const result = await service.getStats({
      period: 'custom',
      from: '2026-08-01',
      to: '2026-08-31',
    });

    expect(result.period).toBe('custom');
    expect(result.periodLabel).toContain('Từ');
    expect(result.revenue).toBe(8000);
    expect(result.paidOrdersCount).toBe(4);

    const aggregateCall = mockPrisma.paymentOrder.aggregate.mock.calls[0][0];
    expect(aggregateCall.where.paidAt.gte).toEqual(new Date('2026-08-01'));
  });

  it('should filter by 30_days and return appropriate stats', async () => {
    mockPrisma.paymentOrder.aggregate.mockResolvedValue({
      _sum: { amount: 4000 },
    });
    mockPrisma.paymentOrder.count
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(3);

    mockPrisma.paymentOrder.groupBy.mockResolvedValue([]);

    const result = await service.getStats({ period: '30_days' });

    expect(result.period).toBe('30_days');
    expect(result.periodLabel).toBe('30 ngày qua');
    expect(result.revenue).toBe(4000);
  });
});

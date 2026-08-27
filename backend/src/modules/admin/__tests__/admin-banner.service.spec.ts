import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminBannerService } from '../banner/admin-banner.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { BannerPosition, BannerAudience } from '../banner/dto/create-banner.dto';

describe('AdminBannerService', () => {
  let service: AdminBannerService;
  let prisma: PrismaService;

  const mockPrisma = {
    adminBanner: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockAuditLog = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBannerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
      ],
    }).compile();

    service = module.get<AdminBannerService>(AdminBannerService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create banner and record audit log', async () => {
    const createdBanner = {
      id: 'banner-1',
      title: 'Summer Sale',
      imageUrl: 'https://example.com/banner.png',
      position: 'dashboard_top',
      priority: 10,
      isActive: true,
      impressions: 0,
      clicks: 0,
    };
    mockPrisma.adminBanner.create.mockResolvedValue(createdBanner);

    const result = await service.createBanner(
      {
        title: 'Summer Sale',
        imageUrl: 'https://example.com/banner.png',
        position: BannerPosition.DASHBOARD_TOP,
        targetAudience: BannerAudience.ALL,
      },
      'admin-id',
      'superadmin@vichat.vn',
    );

    expect(result.id).toBe('banner-1');
    expect(mockAuditLog.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CREATE_BANNER' }),
    );
  });

  it('should filter active banners according to user package', async () => {
    const banners = [
      { id: 'b1', targetAudience: 'all', targetTenantIds: [], priority: 10 },
      { id: 'b2', targetAudience: 'free_only', targetTenantIds: [], priority: 5 },
      { id: 'b3', targetAudience: 'pro_only', targetTenantIds: [], priority: 1 },
    ];
    mockPrisma.adminBanner.findMany.mockResolvedValue(banners);

    const proBanners = await service.getActiveBanners('dashboard_top', 'tenant-1', 'pro');
    expect(proBanners.map((b) => b.id)).toEqual(['b1', 'b3']);

    const freeBanners = await service.getActiveBanners('dashboard_top', 'tenant-2', 'free');
    expect(freeBanners.map((b) => b.id)).toEqual(['b1', 'b2']);
  });
});

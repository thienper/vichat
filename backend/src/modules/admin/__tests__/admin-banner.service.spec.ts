import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminBannerService } from '../banner/admin-banner.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { R2Service } from '../../../infra/r2.service';
import { BannerPosition, BannerAudience, BannerType } from '../banner/dto/create-banner.dto';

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

  const mockR2Service = {
    uploadFile: jest.fn().mockResolvedValue('https://pub-r2.dev/banners/123_test.png'),
    deleteFile: jest.fn().mockResolvedValue(true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBannerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
        { provide: R2Service, useValue: mockR2Service },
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

  it('should create and update image_slider banner with slides and interval', async () => {
    const sliderBanner = {
      id: 'slider-1',
      title: 'Carousel Khuyến Mãi AI',
      type: 'image_slider',
      sliderImages: [
        { imageUrl: 'https://example.com/slide1.jpg', title: 'Slide 1' },
        { imageUrl: 'https://example.com/slide2.jpg', title: 'Slide 2' },
      ],
      sliderInterval: 5,
      position: 'dashboard_inline',
      isActive: true,
    };
    mockPrisma.adminBanner.create.mockResolvedValue(sliderBanner);

    const created = await service.createBanner(
      {
        title: 'Carousel Khuyến Mãi AI',
        type: BannerType.IMAGE_SLIDER,
        sliderImages: [
          { imageUrl: 'https://example.com/slide1.jpg', title: 'Slide 1' },
          { imageUrl: 'https://example.com/slide2.jpg', title: 'Slide 2' },
        ],
        sliderInterval: 5,
        position: BannerPosition.DASHBOARD_INLINE,
      },
      'admin-id',
    );

    expect(created.type).toBe('image_slider');
    expect(created.sliderImages).toHaveLength(2);
    expect(created.sliderInterval).toBe(5);
  });

  describe('Time range and schedule filtering', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('should correctly display banner with 08:00-00:00 range at 14:30 and 23:59, and hide at 03:00', async () => {
      const banners = [
        {
          id: 'b-time-midnight',
          targetAudience: 'all',
          targetTenantIds: [],
          priority: 10,
          displayTimeRange: '08:00-00:00',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        },
      ];
      mockPrisma.adminBanner.findMany.mockResolvedValue(banners);

      // 1. At 14:30 (inside daytime range)
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-08-29T14:30:00'));
      const activeAt1430 = await service.getActiveBanners('top_header');
      expect(activeAt1430).toHaveLength(1);
      expect(activeAt1430[0].id).toBe('b-time-midnight');

      // 2. At 23:59 (end of day inside 08:00-00:00 range)
      jest.setSystemTime(new Date('2026-08-29T23:59:00'));
      const activeAt2359 = await service.getActiveBanners('top_header');
      expect(activeAt2359).toHaveLength(1);
      expect(activeAt2359[0].id).toBe('b-time-midnight');

      // 3. At 03:00 (early morning outside range)
      jest.setSystemTime(new Date('2026-08-29T03:00:00'));
      const activeAt0300 = await service.getActiveBanners('top_header');
      expect(activeAt0300).toHaveLength(0);
    });

    it('should support cross-midnight overnight time range e.g. 22:00-06:00', async () => {
      const banners = [
        {
          id: 'b-overnight',
          targetAudience: 'all',
          targetTenantIds: [],
          priority: 10,
          displayTimeRange: '22:00-06:00',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        },
      ];
      mockPrisma.adminBanner.findMany.mockResolvedValue(banners);

      jest.useFakeTimers();

      // At 23:30 (active)
      jest.setSystemTime(new Date('2026-08-29T23:30:00'));
      const activeAt2330 = await service.getActiveBanners('top_header');
      expect(activeAt2330).toHaveLength(1);

      // At 04:00 (active)
      jest.setSystemTime(new Date('2026-08-29T04:00:00'));
      const activeAt0400 = await service.getActiveBanners('top_header');
      expect(activeAt0400).toHaveLength(1);

      // At 12:00 noon (inactive)
      jest.setSystemTime(new Date('2026-08-29T12:00:00'));
      const activeAt1200 = await service.getActiveBanners('top_header');
      expect(activeAt1200).toHaveLength(0);
    });

    it('should filter by daysOfWeek', async () => {
      const banners = [
        {
          id: 'b-monday',
          targetAudience: 'all',
          targetTenantIds: [],
          priority: 10,
          daysOfWeek: [1], // Monday only
        },
        {
          id: 'b-sunday',
          targetAudience: 'all',
          targetTenantIds: [],
          priority: 10,
          daysOfWeek: [0], // Sunday only
        },
      ];
      mockPrisma.adminBanner.findMany.mockResolvedValue(banners);

      // Simulate Monday (e.g. 2026-08-24 is a Monday)
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-08-24T10:00:00'));

      const activeBanners = await service.getActiveBanners('top_header');
      expect(activeBanners.map((b) => b.id)).toEqual(['b-monday']);
    });
  });

  describe('Cloudflare R2 Upload & Cleanup', () => {
    it('should upload banner image to R2', async () => {
      const buffer = Buffer.from('fake-image-content');
      const result = await service.uploadBannerImage(buffer, 'banner-promo.png', 'image/png');

      expect(mockR2Service.uploadFile).toHaveBeenCalled();
      expect(result.url).toBe('https://pub-r2.dev/banners/123_test.png');
      expect(result.key).toContain('banners/');
    });

    it('should delete banner image from R2 using key or url', async () => {
      const result = await service.deleteBannerImage('https://pub-r2.dev/banners/sample_banner.png');
      expect(mockR2Service.deleteFile).toHaveBeenCalledWith('banners/sample_banner.png');
      expect(result.success).toBe(true);
    });

    it('should clean up R2 image files when deleting banner', async () => {
      mockPrisma.adminBanner.findUnique.mockResolvedValue({
        id: 'banner-to-del',
        imageUrl: 'https://pub-r2.dev/banners/123_del.png',
        fallbackImageUrl: 'https://pub-r2.dev/banners/fallback.png',
        sliderImages: [{ imageUrl: 'https://pub-r2.dev/banners/slide1.png' }],
      });
      mockPrisma.adminBanner.delete.mockResolvedValue({});

      await service.deleteBanner('banner-to-del', 'admin-id');
      expect(mockPrisma.adminBanner.delete).toHaveBeenCalledWith({ where: { id: 'banner-to-del' } });
      expect(mockR2Service.deleteFile).toHaveBeenCalledWith('banners/123_del.png');
      expect(mockR2Service.deleteFile).toHaveBeenCalledWith('banners/fallback.png');
      expect(mockR2Service.deleteFile).toHaveBeenCalledWith('banners/slide1.png');
    });

    it('should save appearanceDelaySeconds and modalLayout settings', async () => {
      mockPrisma.adminBanner.create.mockResolvedValue({
        id: 'banner-popup-1',
        title: 'Popup Khuyến Mãi 5 Giây',
        position: 'popup_modal',
        modalLayout: 'image_only',
        modalSize: 'large',
        imageFit: 'contain',
        mobileLayout: 'bottom_sheet',
        appearanceDelaySeconds: 5,
      });

      const result = await service.createBanner(
        {
          title: 'Popup Khuyến Mãi 5 Giây',
          position: BannerPosition.POPUP_MODAL,
          targetAudience: BannerAudience.ALL,
          modalLayout: 'image_only' as any,
          modalSize: 'large' as any,
          imageFit: 'contain' as any,
          mobileLayout: 'bottom_sheet' as any,
          appearanceDelaySeconds: 5,
        },
        'admin-id',
        'superadmin@vichat.vn',
      );

      expect(mockPrisma.adminBanner.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            appearanceDelaySeconds: 5,
            modalLayout: 'image_only',
            modalSize: 'large',
          }),
        }),
      );
      expect(result.id).toBe('banner-popup-1');
    });
  });
});



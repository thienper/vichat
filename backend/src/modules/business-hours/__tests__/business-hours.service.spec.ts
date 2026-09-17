import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { BusinessHoursService, BusinessHoursConfig } from '../business-hours.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('BusinessHoursService (P2 — Ca làm việc/Giờ hành chính)', () => {
  let service: BusinessHoursService;

  const mockPrismaService = {
    tenantSetting: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessHoursService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<BusinessHoursService>(BusinessHoursService);
    jest.clearAllMocks();
  });

  describe('isWithinBusinessHours', () => {
    const config: BusinessHoursConfig = {
      enabled: true,
      timezone: 'Asia/Ho_Chi_Minh',
      schedule: [{ dayOfWeek: 1, start: '08:00', end: '18:00' }], // chỉ Thứ 2
      autoReplyMessage: 'ngoài giờ',
    };

    it('enabled=false → luôn coi như trong giờ bất kể thời điểm nào', () => {
      const disabled = { ...config, enabled: false };
      const midnight = new Date('2026-08-16T17:00:00.000Z'); // Chủ nhật đêm khuya giờ VN
      expect(service.isWithinBusinessHours(disabled, midnight)).toBe(true);
    });

    it('trong khung giờ + đúng ngày → true', () => {
      // Thứ 2 17/08/2026, 10:00 giờ VN (UTC+7) = 03:00 UTC
      const monday10am = new Date('2026-08-17T03:00:00.000Z');
      expect(service.isWithinBusinessHours(config, monday10am)).toBe(true);
    });

    it('đúng ngày nhưng ngoài khung giờ → false', () => {
      // Thứ 2 17/08/2026, 20:00 giờ VN = 13:00 UTC — sau 18h
      const monday8pm = new Date('2026-08-17T13:00:00.000Z');
      expect(service.isWithinBusinessHours(config, monday8pm)).toBe(false);
    });

    it('đúng giờ nhưng sai ngày (lịch chỉ có Thứ 2) → false', () => {
      // Thứ 3 18/08/2026, 10:00 giờ VN = 03:00 UTC
      const tuesday10am = new Date('2026-08-18T03:00:00.000Z');
      expect(service.isWithinBusinessHours(config, tuesday10am)).toBe(false);
    });

    it('rơi vào ngày nghỉ lễ (holiday) → false dù đang trong khung giờ', () => {
      const holidayConfig: BusinessHoursConfig = {
        ...config,
        holidays: [
          { name: 'Nghỉ lễ 17/8', startDate: '2026-08-17', endDate: '2026-08-17' },
        ],
      };
      // Thứ 2 17/08/2026, 10:00 VN
      const monday10am = new Date('2026-08-17T03:00:00.000Z');
      expect(service.isWithinBusinessHours(holidayConfig, monday10am)).toBe(false);
    });

    it('rơi vào ngày làm bù (compensatory day) ngoài lịch tuần → true nếu trong giờ làm bù', () => {
      const compConfig: BusinessHoursConfig = {
        ...config,
        compensatoryDays: [
          { date: '2026-08-16', start: '08:00', end: '12:00', note: 'Chủ nhật làm bù' },
        ],
      };
      // Chủ nhật 16/08/2026 10:00 giờ VN = 03:00 UTC
      const sunday10am = new Date('2026-08-16T03:00:00.000Z');
      expect(service.isWithinBusinessHours(compConfig, sunday10am)).toBe(true);

      // Chủ nhật 16/08/2026 14:00 giờ VN = 07:00 UTC (quá 12:00)
      const sunday2pm = new Date('2026-08-16T07:00:00.000Z');
      expect(service.isWithinBusinessHours(compConfig, sunday2pm)).toBe(false);
    });
  });

  describe('getConfig', () => {
    it('chưa có setting nào → trả về default (enabled: false)', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue(null);
      const result = await service.getConfig('tenant-1');
      expect(result.enabled).toBe(false);
    });

    it('có setting → parse JSON và merge với default', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue({
        value: JSON.stringify({ enabled: true, autoReplyMessage: 'custom' }),
      });
      const result = await service.getConfig('tenant-1');
      expect(result.enabled).toBe(true);
      expect(result.autoReplyMessage).toBe('custom');
      expect(result.timezone).toBe('Asia/Ho_Chi_Minh'); // giữ default vì không override
    });

    it('JSON hỏng → fallback về default thay vì throw', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue({ value: 'not json{{{' });
      const result = await service.getConfig('tenant-1');
      expect(result.enabled).toBe(false);
    });
  });

  describe('updateConfig', () => {
    it('OrgAdmin cập nhật được, upsert vào TenantSetting', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantSetting.upsert.mockResolvedValue({});

      const actor = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
      await service.updateConfig('tenant-1', actor, { enabled: true });

      expect(mockPrismaService.tenantSetting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId_key: { tenantId: 'tenant-1', key: 'business_hours' } },
        }),
      );
    });

    it('Staff không có quyền cập nhật', async () => {
      const actor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };
      await expect(service.updateConfig('tenant-1', actor, { enabled: true })).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrismaService.tenantSetting.upsert).not.toHaveBeenCalled();
    });

    it('Manager cập nhật được (đã nới quyền cho single-person shop)', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantSetting.upsert.mockResolvedValue({});

      const actor = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };
      await service.updateConfig('tenant-1', actor, { enabled: true });

      expect(mockPrismaService.tenantSetting.upsert).toHaveBeenCalled();
    });
  });
});

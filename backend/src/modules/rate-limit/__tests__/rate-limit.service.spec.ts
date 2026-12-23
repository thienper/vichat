import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { RateLimitService } from '../rate-limit.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('RateLimitService', () => {
  let service: RateLimitService;
  let prisma: any;

  const mockAntiBanConfig = {
    id: 'cfg-1',
    tenantId: 'tenant-1',
    enabled: true,
    workHoursEnabled: false,
    workHoursFrom: '07:00 AM',
    workHoursTo: '11:30 PM',
    dailyCapOut: 500,
    minIntervalSec: 20,
    maxIntervalSec: 40,
  };

  beforeEach(async () => {
    prisma = {
      antiBanConfig: {
        findUnique: jest.fn().mockResolvedValue(mockAntiBanConfig),
        create: jest.fn().mockResolvedValue(mockAntiBanConfig),
        upsert: jest.fn().mockResolvedValue(mockAntiBanConfig),
      },
      message: {
        count: jest.fn().mockResolvedValue(10),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RateLimitService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<RateLimitService>(RateLimitService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return config for tenant', async () => {
    const config = await service.getConfig('tenant-1');
    expect(config).toEqual(mockAntiBanConfig);
    expect(prisma.antiBanConfig.findUnique).toHaveBeenCalledWith({ where: { tenantId: 'tenant-1' } });
  });

  it('should save config for tenant and validate interval range', async () => {
    const updated = await service.saveConfig('tenant-1', { dailyCapOut: 600 });
    expect(updated).toEqual(mockAntiBanConfig);
    expect(prisma.antiBanConfig.upsert).toHaveBeenCalled();

    // Kiểm tra khoảng giãn cách hợp lệ / không hợp lệ
    prisma.antiBanConfig.upsert.mockClear();
    await expect(
      service.saveConfig('tenant-1', { minIntervalSec: 50, maxIntervalSec: 30 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.antiBanConfig.upsert).not.toHaveBeenCalled();

    await expect(service.saveConfig('tenant-1', { minIntervalSec: 90 })).rejects.toBeInstanceOf(
      BadRequestException,
    );

    await service.saveConfig('tenant-1', { minIntervalSec: 20, maxIntervalSec: 40 });
    const arg = prisma.antiBanConfig.upsert.mock.calls[0][0];
    expect(arg.update).toMatchObject({ minIntervalSec: 20, maxIntervalSec: 40 });
    expect(arg.create).toMatchObject({ minIntervalSec: 20, maxIntervalSec: 40 });
  });

  it('should allow sending when under limits and enforce random interval per channel', async () => {
    const check = await service.checkCanSend('tenant-1');
    expect(check.allowed).toBe(true);

    // 1. recordSent bốc ngẫu nhiên [min, max] và chặn kênh đó tới hết khoảng chờ
    const spy = jest.spyOn(service as any, 'randomBetween').mockReturnValue(33);
    await service.recordSent('tenant-1', 'ch-1');
    expect(spy).toHaveBeenCalledWith(20, 40);
    const blocked = await service.checkCanSend('tenant-1', 'ch-1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.kind).toBe('interval');
    expect(blocked.waitSeconds).toBeGreaterThan(0);
    expect(blocked.waitSeconds).toBeLessThanOrEqual(33);
    expect(blocked.retryAfterSeconds).toBe(blocked.waitSeconds);

    // 2. Kênh khác không bị ảnh hưởng
    expect((await service.checkCanSend('tenant-1', 'ch-2')).allowed).toBe(true);

    // 3. Được gửi lại khi đã qua khoảng chờ
    (service as any).channelNextAllowedAt.clear();
    spy.mockReturnValue(25);
    const t0 = Date.now();
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(t0);
    await service.recordSent('tenant-1', 'ch-1');
    nowSpy.mockReturnValue(t0 + 26_000);
    expect((await service.checkCanSend('tenant-1', 'ch-1')).allowed).toBe(true);
    nowSpy.mockRestore();
    spy.mockRestore();

    // 4. randomBetween luôn nằm trong [min, max]
    const rb = (service as any).randomBetween.bind(service) as (a: number, b: number) => number;
    for (let i = 0; i < 500; i++) {
      const v = rb(20, 40);
      expect(v).toBeGreaterThanOrEqual(20);
      expect(v).toBeLessThanOrEqual(40);
    }
    expect(rb(30, 30)).toBe(30);

    // 5. recordSent không throw khi đọc DB lỗi
    prisma.antiBanConfig.findUnique.mockRejectedValueOnce(new Error('DB down'));
    await expect(service.recordSent('tenant-1', 'ch-1')).resolves.toBeUndefined();

    // 6. Tắt Anti-ban thì không giãn cách
    (service as any).channelNextAllowedAt.clear();
    prisma.antiBanConfig.findUnique.mockResolvedValue({ ...mockAntiBanConfig, enabled: false });
    await service.recordSent('tenant-1', 'ch-1');
    expect((await service.checkCanSend('tenant-1', 'ch-1')).allowed).toBe(true);

    // 7. waitForSlot đợi hết khoảng giãn cách rồi mới cho gửi
    prisma.antiBanConfig.findUnique.mockResolvedValue(mockAntiBanConfig);
    jest.spyOn(service as any, 'randomBetween').mockReturnValue(30);
    const sleep = jest.spyOn(service as any, 'sleep').mockImplementation(async () => {
      (service as any).channelNextAllowedAt.clear();
    });
    await service.recordSent('tenant-1', 'ch-1');
    const slotRes = await service.waitForSlot('tenant-1', 'ch-1');
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep.mock.calls[0][0]).toBeGreaterThan(0);
    expect(slotRes.allowed).toBe(true);

    // 8. waitForSlot không đợi khi bị chặn cứng (daily cap)
    sleep.mockClear();
    prisma.message.count.mockResolvedValueOnce(600);
    const hardRes = await service.waitForSlot('tenant-1', 'ch-1');
    expect(hardRes.allowed).toBe(false);
    expect(hardRes.kind).toBe('daily_cap');
    expect(sleep).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('should block sending when daily cap is reached', async () => {
    prisma.message.count.mockResolvedValue(600);
    const check = await service.checkCanSend('tenant-1');
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain('Đã đạt giới hạn');
  });

  it('should return stats with remaining quota', async () => {
    prisma.message.count.mockResolvedValue(50);
    const stats = await service.getStats('tenant-1');
    expect(stats.todayOutboundCount).toBe(50);
    expect(stats.remainingQuota).toBe(450);
  });
});

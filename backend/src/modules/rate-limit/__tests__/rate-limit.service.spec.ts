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
    minIntervalSec: 3,
    warmUpDays: 40,
    warmUpCapDays1to7: 58,
    warmUpCapDays8to40: 500,
    burstMaxMessages: 40,
    burstSec: 240,
    duplicateMaxCustomers: 5,
    duplicateSec: 3600,
    phoneLookupMaxPer10Min: 5,
    bannerBurstRed: 8,
    bannerCapPercentRed: 80,
    bannerCapPercentYellow: 50,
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

  it('should save config for tenant', async () => {
    const updated = await service.saveConfig('tenant-1', { dailyCapOut: 600 });
    expect(updated).toEqual(mockAntiBanConfig);
    expect(prisma.antiBanConfig.upsert).toHaveBeenCalled();
  });

  it('should allow sending when under limits', async () => {
    const check = await service.checkCanSend('tenant-1');
    expect(check.allowed).toBe(true);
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

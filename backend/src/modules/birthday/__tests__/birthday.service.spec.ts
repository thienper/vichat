import { Test, TestingModule } from '@nestjs/testing';
import { BirthdayService } from '../birthday.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { RateLimitService } from '../../rate-limit/rate-limit.service';

describe('BirthdayService', () => {
  let service: BirthdayService;
  let prisma: any;
  let inboxService: any;
  let rateLimitService: any;

  const mockBirthdayConfig = {
    id: 'bday-cfg-1',
    tenantId: 'tenant-1',
    isEnabled: true,
    messageTemplate: 'Chúc mừng sinh nhật {ten}!',
    sendHour: '08:00',
    minBirthYear: 1980,
    maxBirthYear: 2010,
    channelIds: [],
  };

  beforeEach(async () => {
    prisma = {
      birthdayConfig: {
        findUnique: jest.fn().mockResolvedValue(mockBirthdayConfig),
        create: jest.fn().mockResolvedValue(mockBirthdayConfig),
        upsert: jest.fn().mockResolvedValue(mockBirthdayConfig),
        findMany: jest.fn().mockResolvedValue([mockBirthdayConfig]),
      },
      customer: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      birthdayLog: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({ id: 'log-1' }),
      },
      conversation: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'conv-1',
          customer: { name: 'Lan Anh', phone: '0912345678' },
        }),
      },
    };

    inboxService = {
      sendMessage: jest.fn().mockResolvedValue({ id: 'msg-1' }),
    };

    rateLimitService = {
      checkCanSend: jest.fn().mockResolvedValue({ allowed: true }),
      recordSent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BirthdayService,
        { provide: PrismaService, useValue: prisma },
        { provide: InboxService, useValue: inboxService },
        { provide: RateLimitService, useValue: rateLimitService },
      ],
    }).compile();

    service = module.get<BirthdayService>(BirthdayService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should get birthday config', async () => {
    const config = await service.getConfig('tenant-1');
    expect(config).toEqual(mockBirthdayConfig);
  });

  it('should save birthday config', async () => {
    const updated = await service.saveConfig('tenant-1', 'user-1', {
      messageTemplate: 'Mừng sinh nhật {ten}',
      sendHour: '09:00',
    });
    expect(updated).toEqual(mockBirthdayConfig);
    expect(prisma.birthdayConfig.upsert).toHaveBeenCalled();
  });

  it('should send test greeting successfully', async () => {
    const result = await service.sendTestGreeting('tenant-1', {
      conversationId: 'conv-1',
      template: 'Happy Birthday {ten}!',
    });
    expect(result.success).toBe(true);
    expect(inboxService.sendMessage).toHaveBeenCalled();
  });
});

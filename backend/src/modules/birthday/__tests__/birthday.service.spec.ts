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
      waitForSlot: jest.fn().mockResolvedValue({ allowed: true }),
      recordSent: jest.fn().mockResolvedValue(undefined),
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

  describe('processTodayBirthdays — giãn cách & biến thể', () => {
    const today = new Date();
    const dob = new Date(1990, today.getMonth(), today.getDate());
    const makeCustomer = (id: string, channelId: string) => ({
      id,
      name: `KH ${id}`,
      phone: '0900000000',
      dateOfBirth: dob,
      conversations: [{ id: `conv-${id}`, channelId }],
    });

    it('chờ slot trước mỗi lời chúc, ghi nhận đúng kênh, và dùng biến thể (không gửi bản gốc)', async () => {
      prisma.birthdayConfig.findMany.mockResolvedValue([
        { ...mockBirthdayConfig, messageVariants: ['Biến thể 1 {ten}', 'Biến thể 2 {ten}'] },
      ]);
      prisma.customer.findMany.mockResolvedValue([makeCustomer('1', 'ch-1'), makeCustomer('2', 'ch-1')]);

      const result = await service.processTodayBirthdays('tenant-1');

      expect(result.sent).toBe(2);
      expect(rateLimitService.waitForSlot).toHaveBeenCalledTimes(2);
      expect(rateLimitService.waitForSlot).toHaveBeenCalledWith('tenant-1', 'ch-1');
      expect(rateLimitService.recordSent).toHaveBeenCalledWith('tenant-1', 'ch-1');
      const sentTexts = inboxService.sendMessage.mock.calls.map((c: any[]) => c[1].content as string);
      expect(sentTexts.every((t: string) => t.startsWith('Biến thể'))).toBe(true);
      // 2 khách, 2 biến thể → mỗi biến thể dùng đúng 1 lần (chia đều, không lặp)
      expect(new Set(sentTexts).size).toBe(2);
    });

    it('dừng khi bị chặn cứng, các khách còn lại để lượt sau', async () => {
      prisma.customer.findMany.mockResolvedValue([
        makeCustomer('1', 'ch-1'),
        makeCustomer('2', 'ch-1'),
        makeCustomer('3', 'ch-1'),
      ]);
      rateLimitService.waitForSlot
        .mockResolvedValueOnce({ allowed: true })
        .mockResolvedValue({ allowed: false, kind: 'work_hours', reason: 'Ngoài giờ' });

      const result = await service.processTodayBirthdays('tenant-1');

      expect(result.sent).toBe(1);
      expect(inboxService.sendMessage).toHaveBeenCalledTimes(1);
    });

    it('không chạy chồng lượt', async () => {
      prisma.customer.findMany.mockResolvedValue([makeCustomer('1', 'ch-1')]);
      let release!: () => void;
      rateLimitService.waitForSlot.mockImplementationOnce(
        () => new Promise((resolve) => (release = () => resolve({ allowed: true }))),
      );

      const first = service.processTodayBirthdays('tenant-1');
      await new Promise((r) => setImmediate(r));
      expect(await service.processTodayBirthdays('tenant-1')).toEqual({ processed: 0, sent: 0, failed: 0 });

      release();
      expect((await first).sent).toBe(1);
      expect(inboxService.sendMessage).toHaveBeenCalledTimes(1);
    });
  });
});

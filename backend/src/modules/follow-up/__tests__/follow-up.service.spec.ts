import { Test, TestingModule } from '@nestjs/testing';
import { FollowUpService } from '../follow-up.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { RateLimitService } from '../../rate-limit/rate-limit.service';

describe('FollowUpService', () => {
  let service: FollowUpService;
  let prisma: any;
  let inboxService: any;
  let rateLimitService: any;

  const mockRule = {
    id: 'rule-1',
    tenantId: 'tenant-1',
    name: 'Nhắc khách sau 24h',
    condition: 'no_reply',
    delayHours: 24,
    maxTimes: 2,
    steps: [
      { stepNumber: 1, delayHours: 24, content: 'Chào {ten}, shop có thể tư vấn thêm gì không ạ?' },
      { stepNumber: 2, delayHours: 48, content: 'Chào {ten}, shop gửi ưu đãi 10% cho bạn nhé!' },
    ],
    messageTemplate: null,
    channelIds: [],
    isEnabled: true,
    createdBy: 'user-1',
  };

  beforeEach(async () => {
    prisma = {
      followUpRule: {
        create: jest.fn().mockResolvedValue(mockRule),
        findMany: jest.fn().mockResolvedValue([mockRule]),
        findFirst: jest.fn().mockResolvedValue(mockRule),
        update: jest.fn().mockResolvedValue(mockRule),
        delete: jest.fn().mockResolvedValue(mockRule),
      },
      conversation: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      followUpLog: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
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
        FollowUpService,
        { provide: PrismaService, useValue: prisma },
        { provide: InboxService, useValue: inboxService },
        { provide: RateLimitService, useValue: rateLimitService },
      ],
    }).compile();

    service = module.get<FollowUpService>(FollowUpService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a multi-step follow-up rule', async () => {
    const created = await service.createRule('tenant-1', 'user-1', {
      name: 'Nhắc khách sau 24h',
      condition: 'no_reply',
      delayHours: 24,
      maxTimes: 2,
      steps: [
        { stepNumber: 1, delayHours: 24, content: 'Chào {ten}' },
        { stepNumber: 2, delayHours: 48, content: 'Khuyến mãi cho {ten}' },
      ],
    });
    expect(created).toEqual(mockRule);
    expect(prisma.followUpRule.create).toHaveBeenCalled();
  });

  it('should list rules for tenant', async () => {
    const list = await service.getRules('tenant-1');
    expect(list.length).toBe(1);
    expect(prisma.followUpRule.findMany).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-1' },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('should toggle rule enabled state', async () => {
    await service.toggleRule('tenant-1', 'rule-1', false);
    expect(prisma.followUpRule.update).toHaveBeenCalledWith({
      where: { id: 'rule-1' },
      data: { isEnabled: false },
    });
  });

  it('should filter out resolved, locked, group conversations, and exclude tagged conversations in processFollowUps', async () => {
    const mockRuleWithExcludes = {
      ...mockRule,
      excludeTagIds: [99],
    };
    prisma.followUpRule.findMany.mockResolvedValue([mockRuleWithExcludes]);

    // Conversation 1: has excluded tag 99 -> should skip
    // Conversation 2: customer has pipelineStage 'closed' -> should skip
    // Conversation 3: valid conversation with elapsed 30h -> should send
    prisma.conversation.findMany.mockResolvedValue([
      {
        id: 'conv-excluded-tag',
        channelId: 'chan-1',
        tagIds: [99],
        customer: { name: 'Khách A', pipelineStage: 'new' },
        messages: [{ createdAt: new Date(Date.now() - 30 * 3600 * 1000), direction: 'inbound' }],
      },
      {
        id: 'conv-closed-stage',
        channelId: 'chan-1',
        tagIds: [],
        customer: { name: 'Khách B', pipelineStage: 'closed' },
        messages: [{ createdAt: new Date(Date.now() - 30 * 3600 * 1000), direction: 'inbound' }],
      },
      {
        id: 'conv-valid',
        channelId: 'chan-1',
        tagIds: [1, 2],
        customer: { name: 'Khách C', pipelineStage: 'interested' },
        messages: [{ createdAt: new Date(Date.now() - 30 * 3600 * 1000), direction: 'inbound' }],
      },
    ]);

    const result = await service.processFollowUps();
    expect(prisma.conversation.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: 'tenant-1',
        isDeleted: false,
        isMuted: false,
        isLocked: false,
        isResolved: false,
        isGroup: false,
      },
      include: {
        customer: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    expect(inboxService.sendMessage).toHaveBeenCalledTimes(1);
    expect(result.sent).toBe(1);
  });

  describe('giãn cách Anti-ban theo từng tin', () => {
    const makeConv = (id: string, channelId: string) => ({
      id,
      channelId,
      tagIds: [],
      customerId: `cus-${id}`,
      customer: { name: `Khách ${id}`, pipelineStage: 'interested' },
      messages: [{ createdAt: new Date(Date.now() - 30 * 3600 * 1000), direction: 'inbound' }],
    });

    it('chờ slot trước MỖI tin và ghi nhận lại sau khi gửi (đúng kênh)', async () => {
      prisma.conversation.findMany.mockResolvedValue([makeConv('a', 'ch-1'), makeConv('b', 'ch-2')]);

      const result = await service.processFollowUps();

      expect(result.sent).toBe(2);
      expect(rateLimitService.waitForSlot.mock.calls).toEqual([
        ['tenant-1', 'ch-1'],
        ['tenant-1', 'ch-2'],
      ]);
      expect(rateLimitService.recordSent.mock.calls).toEqual([
        ['tenant-1', 'ch-1'],
        ['tenant-1', 'ch-2'],
      ]);
    });

    it('dừng ngay khi bị chặn cứng (hết hạn mức/ngoài giờ), không gửi các tin còn lại', async () => {
      prisma.conversation.findMany.mockResolvedValue([
        makeConv('a', 'ch-1'),
        makeConv('b', 'ch-1'),
        makeConv('c', 'ch-1'),
      ]);
      rateLimitService.waitForSlot
        .mockResolvedValueOnce({ allowed: true })
        .mockResolvedValue({ allowed: false, kind: 'daily_cap', reason: 'Đã đạt giới hạn' });

      const result = await service.processFollowUps();

      expect(result.sent).toBe(1);
      expect(inboxService.sendMessage).toHaveBeenCalledTimes(1);
    });

    it('không chạy chồng lượt: lượt gọi thứ 2 khi lượt 1 chưa xong bị bỏ qua', async () => {
      prisma.conversation.findMany.mockResolvedValue([makeConv('a', 'ch-1')]);
      let release!: () => void;
      rateLimitService.waitForSlot.mockImplementationOnce(
        () => new Promise((resolve) => (release = () => resolve({ allowed: true }))),
      );

      const first = service.processFollowUps();
      await new Promise((r) => setImmediate(r)); // để lượt 1 chạy tới chỗ chờ slot
      const second = await service.processFollowUps();
      expect(second).toEqual({ processed: 0, sent: 0, failed: 0 });

      release();
      const firstResult = await first;
      expect(firstResult.sent).toBe(1);
      expect(inboxService.sendMessage).toHaveBeenCalledTimes(1);

      // Sau khi xong, lượt mới lại chạy được
      rateLimitService.waitForSlot.mockResolvedValue({ allowed: true });
      expect(service.processFollowUps()).resolves.toBeDefined();
    });
  });
});

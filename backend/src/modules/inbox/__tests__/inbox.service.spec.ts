import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getQueueToken } from '@nestjs/bull';
import { InboxService } from '../inbox.service';
import { OUTBOUND_SEND_QUEUE, MESSAGE_TRANSLATION_QUEUE } from '../../../infra/queue/queue.constants';
import { InboxGateway } from '../inbox.gateway';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { BridgeRegistry } from '../../channel/contracts/bridge-registry.service';
import { TagAssignService } from '../../tag/tag-assign.service';
import { TagService } from '../../tag/tag.service';
import { NotificationService } from '../../notification/notification.service';
import { BusinessHoursService } from '../../business-hours/business-hours.service';
import { SlaService } from '../../sla/sla.service';
import { AiEngineService } from '../../ai/engine/ai-engine.service';
import { AiRateLimiterService } from '../../ai/engine/ai-rate-limiter.service';
import { PushService } from '../../push/push.service';
import { DeepLTranslationProvider } from '../../translation/deepl-translation.provider';
import { TranslationService } from '../../translation/translation.service';
import { ActorScope } from '../../staff/staff-scope';

describe('InboxService - receiveGroupMessages Logic', () => {
  let service: InboxService;

  const mockPrismaService = {
    // Hỗ trợ cả 2 dạng $transaction: array-form ([p1, p2]) dùng Promise.all,
    // và callback-form (async (tx) => {...}) dùng chính mockPrismaService làm tx.
    $transaction: jest.fn((arg: any) => {
      if (typeof arg === 'function') return arg(mockPrismaService);
      return Promise.all(arg);
    }),
    channel: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    aiConfig: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
    aiAuditLog: {
      create: jest.fn().mockResolvedValue({}),
    },
    conversation: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
    },
    customer: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    message: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    webhookEvent: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    user: {
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
    },
    assignmentHistory: {
      create: jest.fn(),
      createMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
    },
  };

  const mockR2Service = {};
  const mockMediaSignService = {
    // Identity: trả về input cho dễ assert (production sẽ sign thật)
    sign: jest.fn().mockImplementation((key: string) => `?sig=mock_${key}`),
    signUrl: jest.fn().mockImplementation((url: string) => `${url}?sig=mock`),
    verify: jest.fn().mockReturnValue(true),
  };
  const mockChannelBridge = {
    platform: 'zalo',
    sendMessage: jest.fn().mockResolvedValue(true),
  };
  const mockBridgeRegistry = {
    tryGet: jest.fn().mockReturnValue(mockChannelBridge),
    get: jest.fn().mockReturnValue(mockChannelBridge),
    getAll: jest.fn().mockReturnValue([mockChannelBridge]),
  };
  const mockInboxGateway = {
    emitNewMessage: jest.fn(),
    emitConversationUpdated: jest.fn(),
    emitMessageUpdated: jest.fn(),
    emitMessageDeleted: jest.fn(),
    emitToUser: jest.fn(),
    emitUnassignedAlert: jest.fn(),
    emitAiSuggestion: jest.fn(),
    emitTyping: jest.fn(),
  };
  const mockTagAssignService = {
    assignToConversation: jest.fn().mockResolvedValue(undefined),
  };
  const mockTagService = {};
  const mockNotificationService = {
    notifyConversationAssigned: jest.fn(),
  };
  // Mặc định: chưa bật giới hạn giờ hành chính → luôn coi như đang trong giờ,
  // giữ nguyên hành vi các test hiện có (không bị auto-reply/chặn auto-assign).
  const mockBusinessHoursService = {
    getConfig: jest.fn().mockResolvedValue({ enabled: false, timezone: 'Asia/Ho_Chi_Minh', schedule: [], autoReplyMessage: '' }),
    isWithinBusinessHours: jest.fn().mockReturnValue(true),
  };
  // Mặc định: SLA chưa bật → computeFirstResponseDueAt trả null, không set gì
  // trên Conversation, giữ nguyên hành vi các test hiện có.
  const mockSlaService = {
    computeFirstResponseDueAt: jest.fn().mockResolvedValue(null),
  };
  const mockAiEngineService = {
    generateReply: jest.fn().mockResolvedValue(null),
  };
  const mockAiRateLimiterService = {
    canReply: jest.fn().mockReturnValue({ allowed: true }),
    recordReply: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string, defaultVal?: string) => defaultVal ?? null),
  };
  const mockPushService = {
    sendToUser: jest.fn().mockResolvedValue({ total: 1, sent: 1, failed: 0, removed: 0 }),
    sendToTenant: jest.fn().mockResolvedValue({ total: 1, sent: 1, failed: 0, removed: 0 }),
  };
  const mockOutboundQueue = {
    add: jest.fn().mockResolvedValue({ id: 'job-1' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InboxService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: R2Service, useValue: mockR2Service },
        { provide: MediaSignService, useValue: mockMediaSignService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: BridgeRegistry, useValue: mockBridgeRegistry },
        { provide: InboxGateway, useValue: mockInboxGateway },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: mockOutboundQueue },
        { provide: getQueueToken(MESSAGE_TRANSLATION_QUEUE), useValue: { add: jest.fn() } },
        { provide: TagAssignService, useValue: mockTagAssignService },
        { provide: TagService, useValue: mockTagService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: BusinessHoursService, useValue: mockBusinessHoursService },
        { provide: SlaService, useValue: mockSlaService },
        { provide: AiEngineService, useValue: mockAiEngineService },
        { provide: AiRateLimiterService, useValue: mockAiRateLimiterService },
        { provide: PushService, useValue: mockPushService },
        { provide: DeepLTranslationProvider, useValue: { translate: jest.fn() } },
        { provide: TranslationService, useValue: { translateMessage: jest.fn() } },
      ],
    }).compile();

    service = module.get<InboxService>(InboxService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('receiveInboundMessage', () => {
    const defaultParams = {
      tenantId: 'tenant-1',
      channelId: 'channel-1',
      platform: 'zalo',
      remoteCustomerUid: 'user-999',
      customerName: 'Nguyen Van A',
      content: 'Hello World',
      isGroup: true,
      groupId: 'group-100',
      groupTitle: 'Nhóm Kinh Doanh',
    };

    it('should ignore inbound message if channel.receiveGroupMessages is false and isGroup is true', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: false, // Disabled receiving group messages
      });

      const result = await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: true,
      });

      expect(result).toBeNull();
      expect(mockPrismaService.conversation.findFirst).not.toHaveBeenCalled();
      expect(mockPrismaService.message.create).not.toHaveBeenCalled();
    });

    it('should process inbound group message if channel.receiveGroupMessages is true', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: true, // Enabled receiving group messages
      });

      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-group-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        title: 'Nhóm Kinh Doanh',
        isGroup: true,
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-1',
        content: 'Hello World',
      });

      const result = await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: true,
      });

      expect(result).toBeDefined();
      expect(mockPrismaService.conversation.create).toHaveBeenCalled();
      expect(mockPrismaService.message.create).toHaveBeenCalled();
    });

    // Regression: nhóm mới với groupTitle rỗng → conv title phải dùng fallback 'Nhóm Chat <groupId>' chứ KHÔNG ghi đè valid title
    it('should create group conversation with placeholder title when groupTitle is empty (regression: Nhóm Zalo <ID> bug)', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: true,
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-group-new',
        title: 'Nhóm Chat group-100',
        isGroup: true,
      });
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-new' });

      await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: true,
        groupTitle: undefined, // Listener fail to fetch real name
      });

      // convTitle sẽ là groupTitle || `Nhóm Chat ${groupId}` = 'Nhóm Chat group-100'
      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'Nhóm Chat group-100',
            isGroup: true,
          }),
        }),
      );
    });

    // Regression: conv đã có title hợp lệ → update path KHÔNG được overwrite bằng undefined
    it('should NOT include title in update data when groupTitle is undefined (regression: ghi đè valid title)', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: true,
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-existing',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'group_group-100',
        title: 'Nhóm Kinh Doanh', // Valid title đã có trong DB
        isGroup: true,
        unreadCount: 0,
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-existing' });
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-2' });

      await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: true,
        groupTitle: undefined, // Listener fail, không ghi đè valid title trong DB
      });

      // Update data KHÔNG được chứa `title` key — inbox.service.ts chỉ spread title khi groupTitle truthy
      const updateCall = mockPrismaService.conversation.update.mock.calls[0][0];
      expect(updateCall.data).not.toHaveProperty('title');
    });

    it('should process 1-on-1 private message even if channel.receiveGroupMessages is false', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: false, // Disabled receiving group messages
      });

      mockPrismaService.customer.findFirst.mockResolvedValue({ id: 'cust-1', name: 'Nguyen Van A' });
      mockPrismaService.customer.update.mockResolvedValue({ id: 'cust-1', name: 'Nguyen Van A' });
      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-private-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        title: 'Nguyen Van A',
        isGroup: false,
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-2',
        content: 'Private Chat',
      });

      const result = await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: false, // Private 1-on-1 chat
        content: 'Private Chat',
      });

      expect(result).toBeDefined();
      expect(mockPrismaService.conversation.create).toHaveBeenCalled();
      expect(mockPrismaService.message.create).toHaveBeenCalled();
    });

    it('should set initial unreadCount to 0 when receiving outbound group message (self-message)', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Telegram Channel',
        receiveMessages: true,
        receiveGroupMessages: true,
      });

      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-group-outbound',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        title: 'Nhóm Kinh Doanh',
        isGroup: true,
        unreadCount: 0,
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-out-1',
        content: 'Self message',
      });

      const result = await service.receiveInboundMessage({
        ...defaultParams,
        isGroup: true,
        direction: 'outbound',
      });

      expect(result).toBeDefined();
      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ unreadCount: 0 }),
        }),
      );
    });

    it('resolves replyToId and saves remoteMessageId when receiving replied inbound message', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        receiveMessages: true,
        receiveGroupMessages: true,
        platform: 'zalo',
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user-123',
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1' });
      mockPrismaService.message.findFirst.mockResolvedValue({
        id: 'target-db-msg-id',
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'new-inbound-msg',
        replyToId: 'target-db-msg-id',
        remoteId: 'incoming-remote-id-123',
      });

      await service.receiveInboundMessage({
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        platform: 'zalo',
        remoteCustomerUid: 'user-123',
        customerName: 'Khách hàng',
        content: 'Tin trả lời',
        remoteMessageId: 'incoming-remote-id-123',
        replyToRemoteId: 'quoted-remote-id-456',
      });

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          conversationId: 'conv-1',
          remoteId: { in: ['quoted-remote-id-456'] },
        },
        select: { id: true },
        orderBy: { createdAt: 'desc' },
      });
      expect(mockPrismaService.message.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          remoteId: 'incoming-remote-id-123',
          replyToId: 'target-db-msg-id',
        }),
      });
    });

    it('resolves replyToId from candidate IDs (e.g. globalMsgId and cliMsgId) and saves replySnippet', async () => {
      mockPrismaService.message.findFirst.mockResolvedValueOnce({ id: 'target-cli-msg-id' });

      await service.receiveInboundMessage({
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        platform: 'zalo',
        remoteCustomerUid: 'user-123',
        customerName: 'Khách hàng',
        content: 'Tin trả lời',
        remoteMessageId: 'incoming-remote-id-124',
        replyToRemoteId: '8325789409943',
        replyToCliMsgId: '1790845801625',
        replyQuoteText: 'Nội dung tin gốc',
        replyQuoteSender: 'Trader Nhập Môn',
      });

      expect(mockPrismaService.message.findFirst).toHaveBeenCalledWith({
        where: {
          conversationId: 'conv-1',
          remoteId: { in: ['8325789409943', '1790845801625'] },
        },
        select: { id: true },
        orderBy: { createdAt: 'desc' },
      });
      expect(mockPrismaService.message.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          replyToId: 'target-cli-msg-id',
          metadata: expect.objectContaining({
            replySnippet: expect.objectContaining({
              text: 'Nội dung tin gốc',
              senderName: 'Trader Nhập Môn',
            }),
          }),
        }),
      });
    });

    it('persists status="sent" and channel sender info for outbound echo messages (no stuck spinner)', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'AAA - Web Nhanh',
        avatarUrl: 'https://cdn.example.com/page.jpg',
        platform: 'fb_official',
        receiveMessages: true,
        receiveGroupMessages: true,
      });
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-fb-1',
        name: 'Khách hàng Facebook',
        avatarUrl: null,
      });
      mockPrismaService.customer.update.mockResolvedValue({
        id: 'cust-fb-1',
        name: 'Đại Nguyên',
        avatarUrl: null,
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-fb-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user_30096325243304148',
        title: 'Khách hàng Facebook',
        isGroup: false,
      });
      mockPrismaService.conversation.update.mockResolvedValue({
        id: 'conv-fb-1',
        title: 'Đại Nguyên',
        lastMessageText: 'Xin chào',
        unreadCount: 0,
      });
      mockPrismaService.message.findFirst.mockResolvedValue(null);
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-echo-1',
        tenantId: 'tenant-1',
        conversationId: 'conv-fb-1',
        platform: 'fb_official',
        direction: 'outbound',
        content: 'Xin chào',
        senderName: 'AAA - Web Nhanh',
        senderAvatar: 'https://cdn.example.com/page.jpg',
        status: 'sent',
        createdAt: new Date(),
      });

      await service.receiveInboundMessage({
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        platform: 'fb_official',
        remoteCustomerUid: '30096325243304148',
        customerName: 'Đại Nguyên',
        content: 'Xin chào',
        direction: 'outbound',
        remoteMessageId: 'm_echo_123',
      });

      expect(mockPrismaService.message.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          direction: 'outbound',
          status: 'sent',
          senderName: 'AAA - Web Nhanh',
          senderAvatar: 'https://cdn.example.com/page.jpg',
          remoteId: 'm_echo_123',
        }),
      });
      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'Đại Nguyên',
          }),
        }),
      );
      expect(mockInboxGateway.emitNewMessage).toHaveBeenCalledWith(
        'tenant-1',
        expect.objectContaining({
          id: 'msg-echo-1',
          status: 'sent',
        }),
      );
    });
  });

  describe('Auto-assignment cho hội thoại mới (giao việc)', () => {
    const privateParams = {
      tenantId: 'tenant-1',
      channelId: 'channel-1',
      platform: 'zalo',
      remoteCustomerUid: 'user-999',
      customerName: 'Nguyen Van A',
      content: 'Hello World',
      isGroup: false,
    };

    beforeEach(() => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: true,
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-1', content: 'Hello World' });
      // Mặc định: không ai đủ điều kiện (round-robin rỗng) — từng test override khi cần.
      mockPrismaService.user.findMany.mockResolvedValue([]);
      mockPrismaService.conversation.count.mockResolvedValue(0);
    });

    it('continuity: khách quen có chủ cũ còn active + đủ quyền kênh → gán lại cho chủ cũ, không chạy round-robin', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-1',
        name: 'Nguyen Van A',
        avatarUrl: null,
        assignedUserId: 'staff-2',
      });
      mockPrismaService.user.findFirst.mockResolvedValue({
        maxConcurrentConversations: null,
        channelAccess: [{ id: 'access-1' }],
      });
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-new-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        assignedUserId: 'staff-2',
      });

      await service.receiveInboundMessage(privateParams);

      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ assignedUserId: 'staff-2' }) }),
      );
      expect(mockPrismaService.assignmentHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          conversationId: 'conv-new-1',
          toUserId: 'staff-2',
          action: 'ASSIGN',
          actorId: 'SYSTEM',
        }),
      });
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'staff-2' },
        data: { lastAutoAssignedAt: expect.any(Date) },
      });
      expect(mockNotificationService.notifyConversationAssigned).toHaveBeenCalledWith(
        'tenant-1',
        'staff-2',
        expect.objectContaining({ conversationId: 'conv-new-1', assignedBy: 'SYSTEM' }),
      );
      // Continuity thỏa mãn → không cần query round-robin.
      expect(mockPrismaService.user.findMany).not.toHaveBeenCalled();
    });

    it('round-robin: không có continuity → chọn candidate có lastAutoAssignedAt cũ nhất (null = ưu tiên nhất)', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-2',
        name: 'Nguyen Van A',
        avatarUrl: null,
        assignedUserId: null,
      });
      mockPrismaService.user.findMany.mockResolvedValue([
        { id: 'staff-a', maxConcurrentConversations: null, lastAutoAssignedAt: new Date('2026-01-01') },
        { id: 'staff-b', maxConcurrentConversations: null, lastAutoAssignedAt: null },
      ]);
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-new-2',
        assignedUserId: 'staff-b',
      });

      await service.receiveInboundMessage(privateParams);

      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ assignedUserId: 'staff-b' }) }),
      );
    });

    it('capacity: bỏ qua candidate đã đầy tải, chọn candidate còn slot', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-3',
        name: 'Nguyen Van A',
        avatarUrl: null,
        assignedUserId: null,
      });
      mockPrismaService.user.findMany.mockResolvedValue([
        { id: 'staff-full', maxConcurrentConversations: 1, lastAutoAssignedAt: null },
        { id: 'staff-open', maxConcurrentConversations: 2, lastAutoAssignedAt: new Date() },
      ]);
      // staff-full đã có 1/1 hội thoại mở (đầy tải); staff-open đang có 0/2.
      mockPrismaService.conversation.count.mockImplementation(({ where }: any) =>
        Promise.resolve(where.assignedUserId === 'staff-full' ? 1 : 0),
      );
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-new-3',
        assignedUserId: 'staff-open',
      });

      await service.receiveInboundMessage(privateParams);

      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ assignedUserId: 'staff-open' }) }),
      );
    });

    it('không ai đủ điều kiện → giữ assignedUserId null + bắn unassigned_alert, không ghi AssignmentHistory', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-4',
        name: 'Nguyen Van A',
        avatarUrl: null,
        assignedUserId: null,
      });
      mockPrismaService.user.findMany.mockResolvedValue([]); // không ai có quyền kênh
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-new-4',
        assignedUserId: null,
      });

      await service.receiveInboundMessage(privateParams);

      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ assignedUserId: null }) }),
      );
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitUnassignedAlert).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-new-4',
        channelId: 'channel-1',
      });
    });

    it('chat nhóm: KHÔNG auto-assign cho cá nhân, không bắn unassigned_alert', async () => {
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-group-new',
        isGroup: true,
        assignedUserId: null,
      });

      await service.receiveInboundMessage({
        ...privateParams,
        isGroup: true,
        groupId: 'group-1',
        groupTitle: 'Nhóm test',
      });

      expect(mockPrismaService.user.findMany).not.toHaveBeenCalled();
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitUnassignedAlert).not.toHaveBeenCalled();
    });
  });

  describe('Ca làm việc/Giờ hành chính', () => {
    const privateParams = {
      tenantId: 'tenant-1',
      channelId: 'channel-1',
      platform: 'zalo',
      remoteCustomerUid: 'user-999',
      customerName: 'Nguyen Van A',
      content: 'Hello ngoài giờ',
      isGroup: false,
    };

    beforeEach(() => {
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        name: 'Zalo Channel',
        receiveMessages: true,
        receiveGroupMessages: true,
        platform: 'zalo',
        avatarUrl: null,
      });
      mockPrismaService.conversation.findFirst.mockResolvedValue(null);
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 'cust-1',
        name: 'Nguyen Van A',
        avatarUrl: null,
        assignedUserId: null,
      });
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-1', content: 'Hello ngoài giờ' });
      mockPrismaService.conversation.create.mockResolvedValue({
        id: 'conv-new',
        assignedUserId: null,
        remoteId: 'remote-999',
      });
      mockPrismaService.user.findMany.mockResolvedValue([
        { id: 'staff-a', maxConcurrentConversations: null, lastAutoAssignedAt: null },
      ]);
      mockPrismaService.conversation.count.mockResolvedValue(0);
    });

    it('ngoài giờ hành chính → không auto-assign dù có candidate hợp lệ', async () => {
      mockBusinessHoursService.getConfig.mockResolvedValue({
        enabled: true,
        timezone: 'Asia/Ho_Chi_Minh',
        schedule: [],
        autoReplyMessage: 'ngoài giờ nhé',
      });
      mockBusinessHoursService.isWithinBusinessHours.mockReturnValue(false);
      mockPrismaService.message.findFirst.mockResolvedValue(null);

      await service.receiveInboundMessage(privateParams);

      expect(mockPrismaService.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ assignedUserId: null }) }),
      );
      // Ngoài giờ → pickAutoAssignee trả null ngay, không query round-robin.
      expect(mockPrismaService.user.findMany).not.toHaveBeenCalled();
    });

    it('ngoài giờ hành chính đã bật → tự động trả lời 1 tin đúng nội dung cấu hình', async () => {
      mockBusinessHoursService.getConfig.mockResolvedValue({
        enabled: true,
        timezone: 'Asia/Ho_Chi_Minh',
        schedule: [],
        autoReplyMessage: 'Ngoài giờ làm việc rồi bạn ơi',
      });
      mockBusinessHoursService.isWithinBusinessHours.mockReturnValue(false);
      mockPrismaService.message.findFirst.mockResolvedValue(null); // chưa có auto-reply gần đây

      await service.receiveInboundMessage(privateParams);

      expect(mockChannelBridge.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({ platform: 'zalo' }),
        'remote-999',
        { content: 'Ngoài giờ làm việc rồi bạn ơi' },
      );
      expect(mockPrismaService.message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            direction: 'outbound',
            content: 'Ngoài giờ làm việc rồi bạn ơi',
            metadata: { isBusinessHoursAutoReply: true },
          }),
        }),
      );
    });

    it('đã gửi auto-reply gần đây (debounce) → không gửi lại', async () => {
      mockBusinessHoursService.getConfig.mockResolvedValue({
        enabled: true,
        timezone: 'Asia/Ho_Chi_Minh',
        schedule: [],
        autoReplyMessage: 'ngoài giờ',
      });
      mockBusinessHoursService.isWithinBusinessHours.mockReturnValue(false);
      mockPrismaService.message.findFirst.mockResolvedValue({ id: 'old-auto-reply' });

      const callsBefore = mockChannelBridge.sendMessage.mock.calls.length;
      await service.receiveInboundMessage(privateParams);

      expect(mockChannelBridge.sendMessage.mock.calls.length).toBe(callsBefore);
    });

    it('đang trong giờ hành chính → không gửi auto-reply', async () => {
      mockBusinessHoursService.getConfig.mockResolvedValue({
        enabled: true,
        timezone: 'Asia/Ho_Chi_Minh',
        schedule: [],
        autoReplyMessage: 'ngoài giờ',
      });
      mockBusinessHoursService.isWithinBusinessHours.mockReturnValue(true);

      await service.receiveInboundMessage(privateParams);

      expect(mockChannelBridge.sendMessage).not.toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    it('should reset unreadCount to 0 in database and emit conversation_updated when sending message', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user-123',
        platform: 'zalo',
      });
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1',
        tenantId: 'tenant-1',
        platform: 'zalo',
        name: 'Zalo Account',
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-sent-1',
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        platform: 'zalo',
        direction: 'outbound',
        contentType: 'text',
        content: 'Replying to customer',
        createdAt: new Date(),
      });
      mockPrismaService.conversation.update.mockResolvedValue({
        id: 'conv-1',
        unreadCount: 0,
      });

      const result = await service.sendMessage('tenant-1', {
        conversationId: 'conv-1',
        content: 'Replying to customer',
      });

      expect(result).toBeDefined();
      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: expect.objectContaining({ unreadCount: 0 }),
      });
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-1',
        lastMessageAt: expect.any(String),
        lastMessageText: 'Replying to customer',
        unreadCount: 0,
      });
    });

    it('SLA: tin outbound đầu tiên sau khi được gán → set firstRespondedAt', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user-123',
        platform: 'zalo',
        assignedUserId: 'staff-1',
        firstRespondedAt: null,
      });
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1', tenantId: 'tenant-1', platform: 'zalo', name: 'Zalo Account',
      });
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-1', createdAt: new Date() });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1' });

      await service.sendMessage('tenant-1', { conversationId: 'conv-1', content: 'Xin chào' });

      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: expect.objectContaining({ firstRespondedAt: expect.any(Date) }),
      });
    });

    it('SLA: đã có firstRespondedAt từ trước → KHÔNG ghi đè', async () => {
      const alreadyResponded = new Date('2026-08-17T02:00:00.000Z');
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user-123',
        platform: 'zalo',
        assignedUserId: 'staff-1',
        firstRespondedAt: alreadyResponded,
      });
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1', tenantId: 'tenant-1', platform: 'zalo', name: 'Zalo Account',
      });
      mockPrismaService.message.create.mockResolvedValue({ id: 'msg-2', createdAt: new Date() });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1' });

      await service.sendMessage('tenant-1', { conversationId: 'conv-1', content: 'Tin thứ 2' });

      const call = mockPrismaService.conversation.update.mock.calls[0][0];
      expect(call.data.firstRespondedAt).toBeUndefined();
    });

    it('saves replyToId when provided and returns it in messageResponse', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'channel-1',
        remoteId: 'user-123',
        platform: 'zalo',
      });
      mockPrismaService.channel.findFirst.mockResolvedValue({
        id: 'channel-1', tenantId: 'tenant-1', platform: 'zalo', name: 'Zalo Account',
      });
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-reply-out',
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        platform: 'zalo',
        direction: 'outbound',
        contentType: 'text',
        content: 'Trả lời tin nhắn',
        replyToId: 'target-original-msg-1',
        createdAt: new Date(),
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1' });

      const result = await service.sendMessage('tenant-1', {
        conversationId: 'conv-1',
        content: 'Trả lời tin nhắn',
        replyToId: 'target-original-msg-1',
      });

      expect(mockPrismaService.message.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          replyToId: 'target-original-msg-1',
        }),
      });
      expect(result.replyToId).toBe('target-original-msg-1');
    });
  });

  describe('softDeleteConversation & restoreConversation & hardDeleteConversation', () => {
    it('should soft delete conversation and customer', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        customerId: 'cust-1',
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', isDeleted: true });
      mockPrismaService.customer.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.$transaction.mockResolvedValue([{}, {}]);

      const result = await service.softDeleteConversation('tenant-1', 'conv-1');

      expect(result).toBe(true);
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should restore conversation and customer', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        customerId: 'cust-1',
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', isDeleted: false });
      mockPrismaService.customer.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.$transaction.mockResolvedValue([{}, {}]);

      const result = await service.restoreConversation('tenant-1', 'conv-1');

      expect(result).toBe(true);
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should hard delete conversation and customer from DB atomically', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        customerId: 'cust-1',
      });
      // hardDelete giờ dùng $transaction để đảm bảo atomicity
      mockPrismaService.$transaction.mockResolvedValue([{}, {}]);

      const result = await service.hardDeleteConversation('tenant-1', 'conv-1');

      expect(result).toBe(true);
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      const txArgs = mockPrismaService.$transaction.mock.calls[0][0];
      expect(Array.isArray(txArgs)).toBe(true);
      expect(txArgs).toHaveLength(2); // conversation.delete + customer.delete
    });

    it('getMessages should return paginated messages with limit and hasMore flag', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({ id: 'conv-1', tenantId: 'tenant-1' });
      // read-receipt giờ dùng updateMany với WHERE unreadCount > 0 để tránh race
      mockPrismaService.conversation.updateMany.mockResolvedValue({ count: 0 });
      mockPrismaService.message.findMany.mockResolvedValue([
        { id: 'msg-2', conversationId: 'conv-1', createdAt: new Date() },
        { id: 'msg-1', conversationId: 'conv-1', createdAt: new Date(Date.now() - 1000) },
      ]);

      const res = await service.getMessages('tenant-1', 'conv-1', undefined, undefined, 20);
      expect(res.messages).toHaveLength(2);
      expect(res.hasMore).toBe(false);
      // updateMany phải được gọi với WHERE unreadCount > 0 (atomic race-free)
      expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ unreadCount: { gt: 0 } }),
        }),
      );
    });
  });

  describe('Assignment (P0 giao việc)', () => {
    const orgadmin: ActorScope = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' };
    const staffActor: ActorScope = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' };

    // Test khác trong file (vd softDeleteConversation) override $transaction bằng
    // mockResolvedValue([...]) — jest.clearAllMocks() ở outer beforeEach không xoá
    // implementation đó, nên phải restore lại dạng callback-form ở đây.
    beforeEach(() => {
      mockPrismaService.$transaction.mockImplementation((arg: any) =>
        typeof arg === 'function' ? arg(mockPrismaService) : Promise.all(arg),
      );
    });

    it('assignConversation: OrgAdmin gán mới → tạo AssignmentHistory action ASSIGN và báo cho người được gán', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: null,
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      const result = await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-2');

      expect(result).toEqual({ id: 'conv-1', assignedUserId: 'staff-2' });
      expect(mockPrismaService.assignmentHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          conversationId: 'conv-1',
          fromUserId: null,
          toUserId: 'staff-2',
          action: 'ASSIGN',
          actorId: 'admin-1',
        }),
      });
      expect(mockNotificationService.notifyConversationAssigned).toHaveBeenCalledWith(
        'tenant-1',
        'staff-2',
        expect.objectContaining({ conversationId: 'conv-1', assignedBy: 'admin-1' }),
      );
    });

    it('assignConversation: gán mới (chưa ai giữ) + SLA đang bật → set firstResponseDueAt theo cấu hình', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: null,
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });
      const dueAt = new Date('2026-08-17T04:00:00.000Z');
      mockSlaService.computeFirstResponseDueAt.mockResolvedValueOnce(dueAt);

      await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-2');

      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: expect.objectContaining({
          assignedUserId: 'staff-2',
          firstResponseDueAt: dueAt,
          firstRespondedAt: null,
          slaEscalatedAt: null,
        }),
        select: { id: true, assignedUserId: true },
      });
    });

    it('assignConversation: CHUYỂN giữa 2 người (đã có người giữ trước) → không đụng vào SLA', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-2');

      expect(mockSlaService.computeFirstResponseDueAt).not.toHaveBeenCalled();
      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { assignedUserId: 'staff-2' },
        select: { id: true, assignedUserId: true },
      });
    });

    it('assignConversation: Staff chuyển việc của mình mà không nhập reason → BadRequestException', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
      });

      await expect(
        service.assignConversation('tenant-1', 'conv-1', staffActor, 'staff-2'),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
    });

    it('assignConversation: Staff chuyển việc kèm reason → action REASSIGN, lưu reason', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      await service.assignConversation(
        'tenant-1',
        'conv-1',
        staffActor,
        'staff-2',
        undefined,
        '  Ngoài phạm vi xử lý  ',
      );

      expect(mockPrismaService.assignmentHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          fromUserId: 'staff-1',
          toUserId: 'staff-2',
          action: 'REASSIGN',
          reason: 'Ngoài phạm vi xử lý',
          actorId: 'staff-1',
        }),
      });
    });

    it('selfClaimConversation: claim thành công → tạo AssignmentHistory action SELF_CLAIM', async () => {
      mockPrismaService.conversation.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.selfClaimConversation('tenant-1', 'conv-1', staffActor);

      expect(result).toEqual({ id: 'conv-1', assignedUserId: 'staff-1' });
      expect(mockPrismaService.assignmentHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          conversationId: 'conv-1',
          fromUserId: null,
          toUserId: 'staff-1',
          action: 'SELF_CLAIM',
          actorId: 'staff-1',
        }),
      });
    });

    it('selfClaimConversation: đã có người nhận trước (count=0) → không ghi history, throw Conflict', async () => {
      mockPrismaService.conversation.updateMany.mockResolvedValue({ count: 0 });
      mockPrismaService.conversation.findFirst.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      await expect(
        service.selfClaimConversation('tenant-1', 'conv-1', staffActor),
      ).rejects.toThrow();
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
    });

    it('assignConversation: Staff bị chặn khi hội thoại đã REASSIGN >= 3 lần trong 24h gần nhất', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
      });
      mockPrismaService.assignmentHistory.count.mockResolvedValue(3);

      await expect(
        service.assignConversation('tenant-1', 'conv-1', staffActor, 'staff-2', undefined, 'lý do hợp lệ'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.conversation.update).not.toHaveBeenCalled();
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
    });

    it('assignConversation: OrgAdmin KHÔNG bị chặn bởi giới hạn chuyển việc dù vượt ngưỡng', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.assignmentHistory.count.mockResolvedValue(10);
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      const result = await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-2');

      expect(result).toEqual({ id: 'conv-1', assignedUserId: 'staff-2' });
    });

    it('getAssignmentHistory: Staff không được xem lịch sử hội thoại đang gán cho người khác', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-2',
      });

      await expect(
        service.getAssignmentHistory('tenant-1', 'conv-1', staffActor),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Khóa hội thoại VIP', () => {
    const orgadmin: ActorScope = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' };
    const staffActor: ActorScope = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' };

    // Restore $transaction về dạng callback-form — xem comment tương tự ở
    // describe('Assignment (P0 giao việc)') phía trên.
    beforeEach(() => {
      mockPrismaService.$transaction.mockImplementation((arg: any) =>
        typeof arg === 'function' ? arg(mockPrismaService) : Promise.all(arg),
      );
    });

    it('lockConversation: OrgAdmin khóa được, ghi lockedBy + lockedAt', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({ id: 'conv-1', channelId: 'chan-1' });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', isLocked: true });

      const result = await service.lockConversation('tenant-1', 'conv-1', orgadmin);

      expect(result).toEqual({ id: 'conv-1', isLocked: true });
      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { isLocked: true, lockedBy: 'admin-1', lockedAt: expect.any(Date) },
        select: { id: true, isLocked: true },
      });
    });

    it('lockConversation: Staff không có quyền khóa', async () => {
      await expect(
        service.lockConversation('tenant-1', 'conv-1', staffActor),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.conversation.update).not.toHaveBeenCalled();
    });

    it('unlockConversation: xóa lockedBy/lockedAt', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({ id: 'conv-1', channelId: 'chan-1' });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', isLocked: false });

      await service.unlockConversation('tenant-1', 'conv-1', orgadmin);

      expect(mockPrismaService.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { isLocked: false, lockedBy: null, lockedAt: null },
        select: { id: true, isLocked: true },
      });
    });

    it('assignConversation: Staff bị chặn chuyển hội thoại đang khóa', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
        isLocked: true,
      });

      await expect(
        service.assignConversation('tenant-1', 'conv-1', staffActor, 'staff-2', undefined, 'lý do'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.conversation.update).not.toHaveBeenCalled();
    });

    it('assignConversation: OrgAdmin KHÔNG bị chặn dù hội thoại đang khóa', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-1',
        assignedUserId: 'staff-1',
        isLocked: true,
      });
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2', role: { name: 'staff' }, channelAccess: [{ id: 'acc-1' }] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'staff-2' });

      const result = await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-2');

      expect(result).toEqual({ id: 'conv-1', assignedUserId: 'staff-2' });
    });

    it('assignConversation: người nhận KHÔNG có quyền kênh của hội thoại → BadRequest, không ghi gì', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-A',
        assignedUserId: null,
      });
      // Nhân viên B chỉ quản lý kênh khác → query lọc theo chan-A trả mảng rỗng.
      mockPrismaService.user.findFirst.mockResolvedValue({
        id: 'staff-B',
        role: { name: 'staff' },
        channelAccess: [],
      });

      await expect(
        service.assignConversation('tenant-1', 'conv-1', orgadmin, 'staff-B'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrismaService.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            channelAccess: { where: { channelId: 'chan-A' }, select: { id: true } },
          }),
        }),
      );
      expect(mockPrismaService.conversation.update).not.toHaveBeenCalled();
      expect(mockPrismaService.assignmentHistory.create).not.toHaveBeenCalled();
    });

    it('assignConversation: người nhận là OrgAdmin được miễn kiểm tra quyền kênh', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'chan-A',
        assignedUserId: null,
      });
      mockPrismaService.user.findFirst.mockResolvedValue({
        id: 'admin-2',
        role: { name: 'orgadmin' },
        channelAccess: [],
      });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'conv-1', assignedUserId: 'admin-2' });

      const result = await service.assignConversation('tenant-1', 'conv-1', orgadmin, 'admin-2');
      expect(result.assignedUserId).toBe('admin-2');
    });

    it('getUnassignedQueue: Staff bị từ chối', async () => {
      await expect(service.getUnassignedQueue('tenant-1', staffActor)).rejects.toThrow(ForbiddenException);
    });

    it('getUnassignedQueue: chỉ liệt kê nhân viên có quyền đúng kênh của từng hội thoại; Manager bị giới hạn theo kênh được cấp', async () => {
      const manager: ActorScope = { id: 'mgr-1', tenantId: 'tenant-1', role: 'manager' };
      mockPrismaService.conversation.count.mockResolvedValueOnce(2);
      mockPrismaService.conversation.findMany.mockResolvedValueOnce([
        { id: 'c1', channelId: 'chan-A', platform: 'zalo', title: 'KH 1', avatarUrl: null, isGroup: false, isLocked: false, lastMessageAt: new Date('2026-01-01T00:00:00Z'), lastMessageText: 'hi', unreadCount: 1, customer: { name: 'An', avatarUrl: null } },
        { id: 'c2', channelId: 'chan-B', platform: 'telegram', title: 'KH 2', avatarUrl: null, isGroup: false, isLocked: false, lastMessageAt: null, lastMessageText: null, unreadCount: 0, customer: null },
      ]);
      mockPrismaService.channel.findMany.mockResolvedValueOnce([
        { id: 'chan-A', name: 'Zalo A', platform: 'zalo', avatarUrl: null },
        { id: 'chan-B', name: 'Tele B', platform: 'telegram', avatarUrl: null },
      ]);
      mockPrismaService.user.findMany.mockResolvedValueOnce([
        { id: 'sA', username: 'a', displayName: 'Nhân viên A', avatarUrl: null, maxConcurrentConversations: 2, role: { name: 'staff' }, channelAccess: [{ channelId: 'chan-A' }] },
        { id: 'sB', username: 'b', displayName: null, avatarUrl: null, maxConcurrentConversations: null, role: { name: 'staff' }, channelAccess: [{ channelId: 'chan-B' }] },
      ]);
      mockPrismaService.conversation.groupBy.mockResolvedValueOnce([
        { assignedUserId: 'sA', _count: { _all: 2 } },
      ]);

      const res = await service.getUnassignedQueue('tenant-1', manager, ['chan-A', 'chan-B']);

      // Scope kênh áp vào where của hàng chờ.
      expect(mockPrismaService.conversation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            assignedUserId: null,
            isDeleted: false,
            channelId: { in: ['chan-A', 'chan-B'] },
          }),
        }),
      );
      expect(res.total).toBe(2);
      expect(res.conversations[0].title).toBe('An');
      const chanA = res.channels.find((c) => c.id === 'chan-A')!;
      const chanB = res.channels.find((c) => c.id === 'chan-B')!;
      expect(chanA.assignees.map((a) => a.id)).toEqual(['sA']);
      expect(chanA.assignees[0]).toMatchObject({ openCount: 2, maxConcurrent: 2, isFull: true });
      expect(chanB.assignees.map((a) => a.id)).toEqual(['sB']);
      expect(chanB.assignees[0].displayName).toBe('b');
    });

    it('bulkAssignUnassigned: báo riêng hội thoại đã có người nhận / sai kênh, vẫn giao các hội thoại hợp lệ', async () => {
      mockPrismaService.conversation.findMany.mockResolvedValueOnce([
        { id: 'c1', assignedUserId: null },
        { id: 'c2', assignedUserId: 'someone' },
        { id: 'c3', assignedUserId: null },
      ]);
      // assignConversation('c1') ok; assignConversation('c3') → người nhận không có quyền kênh c3.
      mockPrismaService.conversation.findFirst
        .mockResolvedValueOnce({ id: 'c1', tenantId: 'tenant-1', channelId: 'chan-A', assignedUserId: null })
        .mockResolvedValueOnce({ id: 'c3', tenantId: 'tenant-1', channelId: 'chan-B', assignedUserId: null });
      mockPrismaService.user.findFirst
        .mockResolvedValueOnce({ id: 'sA', role: { name: 'staff' }, channelAccess: [{ id: 'x' }] })
        .mockResolvedValueOnce({ id: 'sA', role: { name: 'staff' }, channelAccess: [] });
      mockPrismaService.conversation.update.mockResolvedValue({ id: 'c1', assignedUserId: 'sA' });

      const res = await service.bulkAssignUnassigned('tenant-1', orgadmin, ['c1', 'c2', 'c3', 'c4'], 'sA');

      expect(res.assignedIds).toEqual(['c1']);
      expect(res.failed.map((f) => f.id).sort()).toEqual(['c2', 'c3', 'c4']);
      expect(res.failed.find((f) => f.id === 'c2')!.message).toMatch(/đã có người nhận/);
      expect(mockPrismaService.conversation.update).toHaveBeenCalledTimes(1);
    });

    it('bulkAssignUnassigned: Staff bị từ chối', async () => {
      await expect(
        service.bulkAssignUnassigned('tenant-1', staffActor, ['c1'], 'sA'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('selfClaimConversation: bị chặn khi hội thoại đang khóa (dù chưa ai nhận)', async () => {
      mockPrismaService.conversation.updateMany.mockResolvedValue({ count: 0 });
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        assignedUserId: null,
        isLocked: true,
      });

      await expect(
        service.selfClaimConversation('tenant-1', 'conv-1', staffActor),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Message Actions', () => {
    const orgadmin: ActorScope = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' };
    const staffActor: ActorScope = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' };

    it('togglePinMessage should toggle pin state and emit event', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({ id: 'msg-1', isPinned: false, conversationId: 'conv-1' });
      mockPrismaService.message.count.mockResolvedValue(1);
      mockPrismaService.message.update.mockResolvedValue({ id: 'msg-1', isPinned: true });

      const res = await service.togglePinMessage('tenant-1', 'msg-1');
      expect(res).toEqual({ id: 'msg-1', isPinned: true });
      expect(mockInboxGateway.emitMessageUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'msg-1',
        conversationId: 'conv-1',
        isPinned: true,
      });
    });

    it('togglePinMessage should throw BadRequestException if max 3 messages are already pinned', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({ id: 'msg-4', isPinned: false, conversationId: 'conv-1' });
      mockPrismaService.message.count.mockResolvedValue(3);

      await expect(service.togglePinMessage('tenant-1', 'msg-4')).rejects.toThrow('Mỗi cuộc hội thoại chỉ được ghim tối đa 3 tin nhắn');
    });

    it('revokeMessage should revoke outbound message and update DB', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({
        id: 'msg-1',
        conversationId: 'conv-1',
        direction: 'outbound',
        isRevoked: false,
        remoteId: 'remote-1',
        platform: 'zalo',
        conversation: { channelId: 'ch-1', remoteId: 'user_123' },
      });
      mockPrismaService.message.update.mockResolvedValue({ id: 'msg-1', isRevoked: true });

      const res = await service.revokeMessage('tenant-1', 'msg-1', orgadmin);
      expect(res).toEqual({ id: 'msg-1', isRevoked: true });
      expect(mockInboxGateway.emitMessageUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'msg-1',
        conversationId: 'conv-1',
        isRevoked: true,
      });
    });

    it('deleteMessage should hard delete message and emit deleted event', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({ id: 'msg-1', conversationId: 'conv-1' });
      mockPrismaService.message.delete.mockResolvedValue({ id: 'msg-1' });

      const res = await service.deleteMessage('tenant-1', 'msg-1', orgadmin);
      expect(res).toEqual({ success: true });
      expect(mockInboxGateway.emitMessageDeleted).toHaveBeenCalledWith('tenant-1', {
        id: 'msg-1',
        conversationId: 'conv-1',
      });
    });

    it('reactToMessage should add emoji reaction if not present', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({ id: 'msg-1', conversationId: 'conv-1', reactions: null });
      mockPrismaService.message.update.mockResolvedValue({ id: 'msg-1', reactions: [{ emoji: '❤️', userId: 'u-1', userName: 'User 1' }] });

      const res = await service.reactToMessage('tenant-1', 'msg-1', '❤️', 'u-1', 'User 1');
      expect(res.id).toBe('msg-1');
      expect(res.reactions).toHaveLength(1);
      expect(mockInboxGateway.emitMessageUpdated).toHaveBeenCalled();
    });

    it('forwardMessage should forward message content to target conversations', async () => {
      mockPrismaService.message.findFirst.mockResolvedValue({
        id: 'msg-1',
        content: 'Forwarded content',
        mediaUrl: null,
        contentType: 'text',
      });
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-2', channelId: 'ch-1', remoteId: 'user_222', platform: 'zalo' },
      ]);
      jest.spyOn(service, 'sendMessage').mockResolvedValue({ id: 'msg-new' } as any);

      const res = await service.forwardMessage('tenant-1', 'msg-1', ['conv-2']);
      expect(res).toEqual({ success: true, sentCount: 1 });
      expect(service.sendMessage).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-2',
        content: 'Forwarded content',
        mediaUrl: undefined,
      });
    });

    it('toggleConversationAi should toggle AI enabled state and emit update', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        aiEnabled: false,
        customer: null,
      });
      mockPrismaService.conversation.update.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        channelId: 'ch-1',
        platform: 'zalo',
        remoteId: 'remote-1',
        aiEnabled: true,
        tags: [],
        tagIds: [],
        unreadCount: 0,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        customer: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await service.toggleConversationAi('tenant-1', 'conv-1', true);
      expect(res.id).toBe('conv-1');
      expect(res.aiEnabled).toBe(true);
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-1',
        aiEnabled: true,
      });
    });

    it('should toggle conversation resolution state (Resolved / Re-open)', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        isResolved: false,
      });
      mockPrismaService.conversation.update.mockResolvedValue({
        id: 'conv-1',
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: 'user-1',
      });

      const res = await service.toggleResolveConversation(
        'tenant-1',
        'conv-1',
        true,
        { id: 'user-1', role: 'staff' },
      );

      expect(res.id).toBe('conv-1');
      expect(res.isResolved).toBe(true);
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-1',
        isResolved: true,
        resolvedAt: expect.any(Date),
        resolvedBy: 'user-1',
      });
    });

    it('togglePin should flip isPinned and emit conversation_updated realtime event', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-pin',
        tenantId: 'tenant-1',
        isPinned: false,
      });
      mockPrismaService.conversation.update.mockResolvedValue({
        id: 'conv-pin',
        tenantId: 'tenant-1',
        isPinned: true,
      });
      mockPrismaService.conversation.findMany.mockResolvedValue([
        {
          id: 'conv-pin',
          tenantId: 'tenant-1',
          channelId: 'ch-1',
          platform: 'zalo',
          remoteId: null,
          isPinned: true,
          isArchived: false,
          isMuted: false,
          isGroup: false,
          unreadCount: 0,
          tags: [],
          tagIds: [],
          customer: null,
          assignedUser: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const res = await service.togglePin('tenant-1', 'conv-pin');

      expect(res.isPinned).toBe(true);
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-pin',
        isPinned: true,
      });
    });
  });
});

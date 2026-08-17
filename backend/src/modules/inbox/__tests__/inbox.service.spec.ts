import { Test, TestingModule } from '@nestjs/testing';
import { InboxService } from '../inbox.service';
import { InboxGateway } from '../inbox.gateway';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ZaloBridgeService } from '../../channel/zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from '../../channel/telegram-bridge/telegram-bridge.service';
import { FbBridgeService } from '../../channel/fb-bridge/fb-bridge.service';
import { TagAssignService } from '../../tag/tag-assign.service';
import { TagService } from '../../tag/tag.service';

describe('InboxService - receiveGroupMessages Logic', () => {
  let service: InboxService;

  const mockPrismaService = {
    $transaction: jest.fn(),
    channel: {
      findFirst: jest.fn(),
    },
    conversation: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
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
  };

  const mockR2Service = {};
  const mockMediaSignService = {
    // Identity: trả về input cho dễ assert (production sẽ sign thật)
    sign: jest.fn().mockImplementation((key: string) => `?sig=mock_${key}`),
    signUrl: jest.fn().mockImplementation((url: string) => `${url}?sig=mock`),
    verify: jest.fn().mockReturnValue(true),
  };
  const mockZaloBridgeService = {
    sendMessage: jest.fn().mockResolvedValue(true),
    getActiveApi: jest.fn().mockReturnValue(null),
  };
  const mockTelegramBridgeService = {
    sendMessage: jest.fn().mockResolvedValue(true),
  };
  const mockFbBridgeService = {
    sendMessage: jest.fn().mockResolvedValue(true),
  };
  const mockInboxGateway = {
    emitNewMessage: jest.fn(),
    emitConversationUpdated: jest.fn(),
    emitMessageUpdated: jest.fn(),
    emitMessageDeleted: jest.fn(),
  };
  const mockTagAssignService = {
    assignToConversation: jest.fn().mockResolvedValue(undefined),
  };
  const mockTagService = {};

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InboxService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: R2Service, useValue: mockR2Service },
        { provide: MediaSignService, useValue: mockMediaSignService },
        { provide: ZaloBridgeService, useValue: mockZaloBridgeService },
        { provide: TelegramBridgeService, useValue: mockTelegramBridgeService },
        { provide: FbBridgeService, useValue: mockFbBridgeService },
        { provide: InboxGateway, useValue: mockInboxGateway },
        { provide: TagAssignService, useValue: mockTagAssignService },
        { provide: TagService, useValue: mockTagService },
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
      // P1 Fix (HIGH #4): hardDelete giờ dùng $transaction để đảm bảo atomicity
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
      // P1 Fix (MEDIUM #5): read-receipt giờ dùng updateMany với WHERE unreadCount > 0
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

  describe('Message Actions', () => {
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

      const res = await service.revokeMessage('tenant-1', 'msg-1');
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

      const res = await service.deleteMessage('tenant-1', 'msg-1');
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
  });
});

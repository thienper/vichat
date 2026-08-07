import { Test, TestingModule } from '@nestjs/testing';
import { InboxService } from '../inbox.service';
import { InboxGateway } from '../inbox.gateway';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { ZaloBridgeService } from '../../channel/zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from '../../channel/telegram-bridge/telegram-bridge.service';
import { FbBridgeService } from '../../channel/fb-bridge/fb-bridge.service';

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
    },
  };

  const mockR2Service = {};
  const mockZaloBridgeService = {};
  const mockTelegramBridgeService = {};
  const mockFbBridgeService = {};
  const mockInboxGateway = {
    emitNewMessage: jest.fn(),
    emitConversationUpdated: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InboxService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: R2Service, useValue: mockR2Service },
        { provide: ZaloBridgeService, useValue: mockZaloBridgeService },
        { provide: TelegramBridgeService, useValue: mockTelegramBridgeService },
        { provide: FbBridgeService, useValue: mockFbBridgeService },
        { provide: InboxGateway, useValue: mockInboxGateway },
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

    it('should hard delete conversation and customer from DB', async () => {
      mockPrismaService.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tenantId: 'tenant-1',
        customerId: 'cust-1',
      });
      mockPrismaService.conversation.delete.mockResolvedValue({ id: 'conv-1' });
      mockPrismaService.customer.delete.mockResolvedValue({ id: 'cust-1' });

      const result = await service.hardDeleteConversation('tenant-1', 'conv-1');

      expect(result).toBe(true);
      expect(mockPrismaService.conversation.delete).toHaveBeenCalledWith({ where: { id: 'conv-1' } });
      expect(mockPrismaService.customer.delete).toHaveBeenCalledWith({ where: { id: 'cust-1' } });
    });
  });
});

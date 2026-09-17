import { Test, TestingModule } from '@nestjs/testing';
import { ChannelService } from '../channel.service';
import { PrismaService } from '../../../infra/prisma.service';
import { BridgeRegistry } from '../contracts/bridge-registry.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('ChannelService', () => {
  let service: ChannelService;
  let prisma: PrismaService;

  const mockChannel = {
    id: 'channel-123',
    tenantId: 'tenant-1',
    platform: 'zalo',
    name: 'Zalo Shop',
    uid: 'zalo_uid_123',
    avatarUrl: null,
    encryptedToken: null,
    encryptedCookie: null,
    isConnected: true,
    receiveMessages: true,
    receiveGroupMessages: true,
    aiEnabled: false,
    aiLevel: 'L1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockBridge = {
    platform: 'zalo',
    connect: jest.fn(),
    disconnect: jest.fn().mockResolvedValue(undefined),
    isActive: jest.fn().mockReturnValue(true),
    validateSession: jest.fn().mockResolvedValue(true),
    sendMessage: jest.fn().mockResolvedValue(true),
  };

  const mockPrismaService = {
    channel: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn(),
      delete: jest.fn(),
    },
    conversation: {
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    message: {
      deleteMany: jest.fn(),
    },
    scheduledMessage: {
      deleteMany: jest.fn(),
    },
    conversationTag: {
      deleteMany: jest.fn(),
    },
    assignmentHistory: {
      deleteMany: jest.fn(),
    },
    customerTag: {
      deleteMany: jest.fn(),
    },
    customerNote: {
      deleteMany: jest.fn(),
    },
    customerGroupMember: {
      deleteMany: jest.fn(),
    },
    customer: {
      deleteMany: jest.fn(),
    },
    staffChannelAccess: {
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(async (cb) => cb(mockPrismaService)),
  };

  const mockBridgeRegistry = {
    get: jest.fn(),
    tryGet: jest.fn().mockReturnValue(mockBridge),
    getAll: jest.fn().mockReturnValue([]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: BridgeRegistry, useValue: mockBridgeRegistry },
      ],
    }).compile();

    service = module.get<ChannelService>(ChannelService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
    mockBridgeRegistry.tryGet.mockReturnValue(mockBridge);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // BR-04 (security batch): các thao tác cấu hình/xóa kênh chỉ dành cho OrgAdmin/Manager.
  const orgadmin = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
  const manager = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };
  const staffActor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };

  describe('getChannels', () => {
    it('should return channels list with receiveGroupMessages field', async () => {
      mockPrismaService.channel.findMany.mockResolvedValue([mockChannel]);

      const result = await service.getChannels('tenant-1');

      expect(result).toHaveLength(1);
      expect(result[0].id).toEqual('channel-123');
      expect(result[0].receiveGroupMessages).toBe(true);
      expect(mockPrismaService.channel.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1' },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('toggleReceiveGroup', () => {
    it('should toggle receiveGroupMessages from true to false', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.channel.update.mockResolvedValue({
        ...mockChannel,
        receiveGroupMessages: false,
      });

      const result = await service.toggleReceiveGroup('tenant-1', 'channel-123', orgadmin, {
        receiveGroupMessages: false,
      });

      expect(result.receiveGroupMessages).toBe(false);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: { receiveGroupMessages: false },
      });
    });

    it('should toggle receiveGroupMessages automatically if DTO is omitted', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.channel.update.mockResolvedValue({
        ...mockChannel,
        receiveGroupMessages: false,
      });

      const result = await service.toggleReceiveGroup('tenant-1', 'channel-123', manager);

      expect(result.receiveGroupMessages).toBe(false);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: { receiveGroupMessages: false },
      });
    });

    it('should throw NotFoundException if channel does not exist', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(null);

      await expect(
        service.toggleReceiveGroup('tenant-1', 'invalid-channel', orgadmin),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when staff tries to toggle', async () => {
      await expect(
        service.toggleReceiveGroup('tenant-1', 'channel-123', staffActor, { receiveGroupMessages: false }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.channel.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('deleteChannel', () => {
    it('Option 1 (disconnect): should call bridge disconnect, set isConnected=false, and clear credentials for Zalo/Telegram', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.channel.update.mockResolvedValue({
        ...mockChannel,
        isConnected: false,
        encryptedCookie: null,
      });

      const result = await service.deleteChannel('tenant-1', 'channel-123', orgadmin, 'disconnect');

      expect(mockBridge.disconnect).toHaveBeenCalledWith('channel-123');
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: {
          isConnected: false,
          encryptedCookie: null,
          encryptedToken: null,
        },
      });
      // Should NOT delete any conversations or the channel itself
      expect(mockPrismaService.conversation.deleteMany).not.toHaveBeenCalled();
      expect(mockPrismaService.channel.delete).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.message).toContain('đăng xuất và ngắt kết nối');
    });

    it('Option 2 (clear_data): should NOT call bridge disconnect, keep channel connected, but clear conversations/messages/customers', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-1', customerId: 'cust-1' },
      ]);

      const result = await service.deleteChannel('tenant-1', 'channel-123', orgadmin, 'clear_data');

      // Bridge disconnect should NOT be called for clear_data (bot remains alive)
      expect(mockBridge.disconnect).not.toHaveBeenCalled();
      // Channel entity itself must NOT be deleted
      expect(mockPrismaService.channel.delete).not.toHaveBeenCalled();
      // Conversations and messages should be deleted
      expect(mockPrismaService.message.deleteMany).toHaveBeenCalledWith({
        where: { conversationId: { in: ['conv-1'] } },
      });
      expect(mockPrismaService.conversation.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-1'] } },
      });
      expect(mockPrismaService.customer.deleteMany).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.message).toContain('làm sạch toàn bộ dữ liệu');
    });

    it('Option 3 (purge_all): should call bridge disconnect, purge all data, and delete the channel entity', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-1', customerId: 'cust-1' },
      ]);

      const result = await service.deleteChannel('tenant-1', 'channel-123', orgadmin, 'purge_all');

      expect(mockBridge.disconnect).toHaveBeenCalledWith('channel-123');
      expect(mockPrismaService.staffChannelAccess.deleteMany).toHaveBeenCalledWith({
        where: { channelId: 'channel-123' },
      });
      expect(mockPrismaService.conversation.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-1'] } },
      });
      expect(mockPrismaService.customer.deleteMany).toHaveBeenCalled();
      expect(mockPrismaService.channel.delete).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
      });
      expect(result.success).toBe(true);
      expect(result.message).toContain('Đã đăng xuất và xóa vĩnh viễn');
    });

    it('should throw NotFoundException if channel not found', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(null);

      await expect(
        service.deleteChannel('tenant-1', 'unknown-channel', orgadmin, 'disconnect'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when staff tries to delete', async () => {
      await expect(
        service.deleteChannel('tenant-1', 'channel-123', staffActor, 'disconnect'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.channel.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('checkChannelStatus', () => {
    it('should validate session and update channel isConnected to true if valid', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockBridge.validateSession.mockResolvedValue(true);
      mockPrismaService.channel.update.mockResolvedValue({
        ...mockChannel,
        isConnected: true,
      });

      const result = await service.checkChannelStatus('tenant-1', 'channel-123');

      expect(mockBridge.validateSession).toHaveBeenCalledWith(mockChannel);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: { isConnected: true },
      });
      expect(result.isConnected).toBe(true);
    });

    it('should update channel isConnected to false if session is invalid/expired', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockBridge.validateSession.mockResolvedValue(false);
      mockPrismaService.channel.update.mockResolvedValue({
        ...mockChannel,
        isConnected: false,
      });

      const result = await service.checkChannelStatus('tenant-1', 'channel-123');

      expect(mockBridge.validateSession).toHaveBeenCalledWith(mockChannel);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: { isConnected: false },
      });
      expect(result.isConnected).toBe(false);
    });
  });

  describe('checkAllChannelsStatus', () => {
    it('should validate all channels in tenant and return updated statuses', async () => {
      const channelA = { ...mockChannel, id: 'channel-a', isConnected: true };
      const channelB = { ...mockChannel, id: 'channel-b', isConnected: true, platform: 'telegram' };

      mockPrismaService.channel.findMany.mockResolvedValue([channelA, channelB]);
      mockBridge.validateSession
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      const result = await service.checkAllChannelsStatus('tenant-1');

      expect(result).toHaveLength(2);
      expect(result[0].isConnected).toBe(true);
      expect(result[1].isConnected).toBe(false);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-b' },
        data: { isConnected: false },
      });
    });
  });
});


import { Test, TestingModule } from '@nestjs/testing';
import { ChannelService } from '../channel.service';
import { PrismaService } from '../../../infra/prisma.service';
import { ZaloBridgeService } from '../zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from '../telegram-bridge/telegram-bridge.service';
import { ChannelListenerService } from '../channel-listener.service';
import { NotFoundException } from '@nestjs/common';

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

  const mockPrismaService = {
    channel: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  const mockZaloBridgeService = {
    startQrSession: jest.fn(),
    getSessionStatus: jest.fn(),
    getFriends: jest.fn(),
    validateSession: jest.fn(),
  };

  const mockTelegramBridgeService = {
    startQrSession: jest.fn(),
    getSessionStatus: jest.fn(),
    testConnection: jest.fn(),
    validateSession: jest.fn(),
  };

  const mockChannelListenerService = {
    ensureListenerForChannel: jest.fn(),
    stopListenerForChannel: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ZaloBridgeService, useValue: mockZaloBridgeService },
        { provide: TelegramBridgeService, useValue: mockTelegramBridgeService },
        { provide: ChannelListenerService, useValue: mockChannelListenerService },
      ],
    }).compile();

    service = module.get<ChannelService>(ChannelService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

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

      const result = await service.toggleReceiveGroup('tenant-1', 'channel-123', {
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

      const result = await service.toggleReceiveGroup('tenant-1', 'channel-123');

      expect(result.receiveGroupMessages).toBe(false);
      expect(mockPrismaService.channel.update).toHaveBeenCalledWith({
        where: { id: 'channel-123' },
        data: { receiveGroupMessages: false },
      });
    });

    it('should throw NotFoundException if channel does not exist', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(null);

      await expect(
        service.toggleReceiveGroup('tenant-1', 'invalid-channel'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});

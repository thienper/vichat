import { Test, TestingModule } from '@nestjs/testing';
import { ChannelController } from '../channel.controller';
import { ChannelService } from '../channel.service';
import { PrismaService } from '../../../infra/prisma.service';
import { Request } from 'express';
import { StaffService } from '../../staff/staff.service';

describe('ChannelController', () => {
  let controller: ChannelController;
  let service: ChannelService;

  const mockChannelResponse = {
    id: 'channel-123',
    tenantId: 'tenant-1',
    platform: 'zalo',
    name: 'Zalo Shop',
    uid: 'zalo_uid_123',
    avatarUrl: null,
    isConnected: true,
    receiveMessages: true,
    receiveGroupMessages: false,
    aiEnabled: false,
    aiLevel: 'L1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockChannelService = {
    getChannels: jest.fn(),
    toggleReceiveGroup: jest.fn(),
  };

  const mockPrismaService = {
    tenant: {
      findFirst: jest.fn().mockResolvedValue({ id: 'tenant-1' }),
    },
  };

  const mockStaffService = {
    getAccessibleChannelIds: jest.fn(),
  };

  const mockRequest = {
    headers: {},
    user: { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' },
  } as unknown as Request;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChannelController],
      providers: [
        { provide: ChannelService, useValue: mockChannelService },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StaffService, useValue: mockStaffService },
      ],
    }).compile();

    controller = module.get<ChannelController>(ChannelController);
    service = module.get<ChannelService>(ChannelService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('toggleReceiveGroup', () => {
    it('should call service.toggleReceiveGroup and return response DTO', async () => {
      mockChannelService.toggleReceiveGroup.mockResolvedValue(mockChannelResponse);

      const result = await controller.toggleReceiveGroup(mockRequest as any, 'channel-123', {
        receiveGroupMessages: false,
      });

      expect(result).toEqual(mockChannelResponse);
      expect(mockChannelService.toggleReceiveGroup).toHaveBeenCalledWith(
        'tenant-1',
        'channel-123',
        { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' },
        { receiveGroupMessages: false },
      );
    });
  });
});

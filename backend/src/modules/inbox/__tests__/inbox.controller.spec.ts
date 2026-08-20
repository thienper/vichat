import { Test, TestingModule } from '@nestjs/testing';
import { InboxController } from '../inbox.controller';
import { InboxService } from '../inbox.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { StaffService } from '../../staff/staff.service';
import { Request } from 'express';

describe('InboxController - Soft Delete & Trash Endpoints', () => {
  let controller: InboxController;
  let inboxService: InboxService;

  const mockInboxService = {
    getConversations: jest.fn(),
    softDeleteConversation: jest.fn(),
    restoreConversation: jest.fn(),
    hardDeleteConversation: jest.fn(),
    getTrashItems: jest.fn(),
    toggleConversationAi: jest.fn(),
    toggleResolveConversation: jest.fn(),
  };

  const mockPrismaService = {
    tenant: {
      findFirst: jest.fn().mockResolvedValue({ id: 'tenant-1' }),
    },
  };

  const mockR2Service = {};
  const mockMediaSignService = {
    sign: jest.fn().mockImplementation((key: string) => `?sig=mock_${key}`),
    signUrl: jest.fn().mockImplementation((url: string) => `${url}?sig=mock`),
    verify: jest.fn().mockReturnValue(true),
  };

  const mockStaffService = {
    getAccessibleChannelIds: jest.fn(),
  };

  const mockReq = {
    user: { tenantId: 'tenant-1' },
    headers: {},
  } as unknown as Request;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InboxController],
      providers: [
        { provide: InboxService, useValue: mockInboxService },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: R2Service, useValue: mockR2Service },
        { provide: MediaSignService, useValue: mockMediaSignService },
        { provide: StaffService, useValue: mockStaffService },
      ],
    }).compile();

    controller = module.get<InboxController>(InboxController);
    inboxService = module.get<InboxService>(InboxService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call softDeleteConversation on controller method', async () => {
    mockInboxService.softDeleteConversation.mockResolvedValue(true);

    const result = await controller.softDeleteConversation(mockReq, 'conv-123');

    expect(mockInboxService.softDeleteConversation).toHaveBeenCalledWith('tenant-1', 'conv-123');
    expect(result).toEqual({ success: true, message: 'Đã chuyển cuộc hội thoại vào thùng rác' });
  });

  it('should call restoreConversation on controller method', async () => {
    mockInboxService.restoreConversation.mockResolvedValue(true);

    const result = await controller.restoreConversation(mockReq, 'conv-123');

    expect(mockInboxService.restoreConversation).toHaveBeenCalledWith('tenant-1', 'conv-123');
    expect(result).toEqual({ success: true, message: 'Đã khôi phục cuộc hội thoại' });
  });

  it('should call hardDeleteConversation on controller method', async () => {
    mockInboxService.hardDeleteConversation.mockResolvedValue(true);

    const result = await controller.hardDeleteConversation(mockReq, 'conv-123');

    expect(mockInboxService.hardDeleteConversation).toHaveBeenCalledWith('tenant-1', 'conv-123');
    expect(result).toEqual({ success: true, message: 'Đã xóa vĩnh viễn dữ liệu cuộc hội thoại và khách hàng' });
  });

  it('should call getTrashItems on controller method', async () => {
    mockInboxService.getTrashItems.mockResolvedValue([{ id: 'conv-123', title: 'Test Trash' }]);

    const result = await controller.getTrashItems(mockReq);

    expect(mockInboxService.getTrashItems).toHaveBeenCalledWith('tenant-1');
    expect(result).toHaveLength(1);
  });

  it('should call toggleConversationAi on controller toggleAi method', async () => {
    mockInboxService.toggleConversationAi = jest.fn().mockResolvedValue({ id: 'conv-123', aiEnabled: true });

    const result = await controller.toggleAi(mockReq, 'conv-123', { aiEnabled: true });

    expect(mockInboxService.toggleConversationAi).toHaveBeenCalledWith(
      'tenant-1',
      'conv-123',
      true,
      undefined,
      undefined,
    );
    expect(result).toEqual({ id: 'conv-123', aiEnabled: true });
  });

  it('should call toggleResolveConversation on controller resolve method', async () => {
    mockInboxService.toggleResolveConversation = jest.fn().mockResolvedValue({
      id: 'conv-123',
      isResolved: true,
      resolvedAt: new Date(),
      resolvedBy: 'user-1',
    });

    const reqWithUser = {
      user: { id: 'user-1', tenantId: 'tenant-1', role: 'staff' },
      headers: {},
    } as unknown as Request;

    const result = await controller.toggleResolveConversation(reqWithUser, 'conv-123', true);

    expect(mockInboxService.toggleResolveConversation).toHaveBeenCalledWith(
      'tenant-1',
      'conv-123',
      true,
      { id: 'user-1', tenantId: 'tenant-1', role: 'staff' },
      undefined,
    );
    expect(result.isResolved).toBe(true);
  });
});

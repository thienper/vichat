import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminAccountService } from '../account/admin-account.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

describe('AdminAccountService', () => {
  let service: AdminAccountService;
  let prisma: any;
  let auditLogService: any;
  let inboxGateway: any;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn().mockResolvedValue({ count: 2 }),
    },
    conversation: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    tenant: {
      findUnique: jest.fn(),
    },
    role: {
      findUnique: jest.fn(),
    },
  };

  const mockAuditLog = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  const mockInboxGateway = {
    emitUserBlocked: jest.fn().mockResolvedValue(undefined),
    emitTenantBlocked: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAccountService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<AdminAccountService>(AdminAccountService);
    prisma = module.get<PrismaService>(PrismaService);
    auditLogService = module.get<AdminAuditLogService>(AdminAuditLogService);
    inboxGateway = module.get<InboxGateway>(InboxGateway);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('toggleActive', () => {
    it('should throw NotFoundException if user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.toggleActive('non-existent', false, 'admin-1', 'admin@vichat.vn'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should block user, revoke refresh tokens, unassign conversations, and emit blocked event when isActive is false', async () => {
      const existingUser = {
        id: 'u-target-1',
        email: 'user@store.vn',
        isActive: true,
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue({
        ...existingUser,
        isActive: false,
      });

      const result = await service.toggleActive('u-target-1', false, 'admin-1', 'admin@vichat.vn');

      expect(result.isActive).toBe(false);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u-target-1' },
        data: { isActive: false },
      });

      // 1. Thu hồi toàn bộ RefreshToken
      expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-target-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });

      // 2. Bỏ gán hội thoại mở
      expect(mockPrisma.conversation.updateMany).toHaveBeenCalledWith({
        where: { assignedUserId: 'u-target-1', isDeleted: false, isLocked: false },
        data: { assignedUserId: null },
      });

      // 3. Gọi WebSocket emitUserBlocked
      expect(mockInboxGateway.emitUserBlocked).toHaveBeenCalledWith('u-target-1');

      // 4. Ghi Audit Log
      expect(mockAuditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'TOGGLE_USER_ACTIVE',
          entityId: 'u-target-1',
          newValue: { isActive: false },
        }),
      );
    });

    it('should unblock user and reset failed logins without revoking tokens when isActive is true', async () => {
      const existingUser = {
        id: 'u-target-1',
        email: 'user@store.vn',
        isActive: false,
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue({
        ...existingUser,
        isActive: true,
      });

      const result = await service.toggleActive('u-target-1', true, 'admin-1', 'admin@vichat.vn');

      expect(result.isActive).toBe(true);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u-target-1' },
        data: {
          isActive: true,
          failedLogins: 0,
          lockedUntil: null,
        },
      });

      expect(mockPrisma.refreshToken.updateMany).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitUserBlocked).not.toHaveBeenCalled();
    });
  });

  describe('updateUser', () => {
    it('should revoke refresh tokens and emit blocked event when isActive is set to false', async () => {
      const existingUser = {
        id: 'u-target-2',
        displayName: 'Old Name',
        role: { name: 'staff' },
        tenantId: 't-1',
        isActive: true,
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue({
        ...existingUser,
        displayName: 'New Name',
        isActive: false,
      });

      await service.updateUser(
        'u-target-2',
        { displayName: 'New Name', isActive: false },
        'admin-1',
        'admin@vichat.vn',
      );

      expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-target-2', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(mockInboxGateway.emitUserBlocked).toHaveBeenCalledWith('u-target-2');
    });
  });
});

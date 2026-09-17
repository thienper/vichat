import { Test, TestingModule } from '@nestjs/testing';
import { StaffService } from '../staff.service';
import { PrismaService } from '../../../infra/prisma.service';
import { MailerService } from '../../../infra/mailer.service';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { PackageFeaturesService } from '../../package-features/package-features.service';

/**
 * P0 (Giao việc): khi 1 nhân viên bị vô hiệu hóa (toggleActive) hoặc xóa mềm
 * (softDelete), mọi hội thoại đang mở họ đang giữ phải tự động trả về
 * "Chưa gán" (assignedUserId = null) + ghi AssignmentHistory (AUTO_UNASSIGN).
 * Chỉ test phần hành vi mới này — các nhánh còn lại của StaffService (quota,
 * CRUD, invite...) đã nằm ngoài phạm vi P0.
 */
describe('StaffService - Auto-unassign khi deactivate/soft-delete (P0 giao việc)', () => {
  let service: StaffService;

  const mockPrismaService: any = {
    $transaction: jest.fn((arg: any) =>
      typeof arg === 'function' ? arg(mockPrismaService) : Promise.all(arg),
    ),
    user: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn(),
    },
    staffAuditLog: {
      create: jest.fn(),
    },
    conversation: {
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
    },
    customer: {
      count: jest.fn().mockResolvedValue(0),
    },
    assignmentHistory: {
      createMany: jest.fn(),
    },
  };

  const mockMailerService = {};
  const mockConfigService = { get: jest.fn() };
  const mockInboxGateway = {
    emitConversationUpdated: jest.fn(),
    emitUnassignedAlert: jest.fn(),
    emitUserBlocked: jest.fn(),
  };

  // PackageFeaturesService stub — không có test nào trong file này đụng quota,
  // nhưng StaffService.constructor giờ yêu cầu nó. Trả về no-op để provider
  // resolve được.
  const mockPackageFeatures: any = {
    assertQuota: jest.fn().mockResolvedValue(undefined),
    assertFeature: jest.fn().mockResolvedValue(undefined),
    getQuotaUsage: jest.fn().mockResolvedValue({
      current: 0,
      max: 0,
      unlimited: true,
      remaining: Number.POSITIVE_INFINITY,
      percent: 0,
    }),
    getQuotaValue: jest.fn().mockResolvedValue(0),
    getFeatureFlag: jest.fn().mockResolvedValue(null),
    invalidateTenant: jest.fn(),
    invalidateAll: jest.fn(),
  };

  const actor = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
  const targetActiveUser = {
    id: 'staff-1',
    tenantId: 'tenant-1',
    isActive: true,
    role: { name: 'staff' },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: MailerService, useValue: mockMailerService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: InboxGateway, useValue: mockInboxGateway },
        { provide: PackageFeaturesService, useValue: mockPackageFeatures },
      ],
    }).compile();

    service = module.get<StaffService>(StaffService);
    jest.clearAllMocks();
    mockPrismaService.conversation.findMany.mockResolvedValue([]);
    mockPrismaService.conversation.count.mockResolvedValue(0);
    mockPrismaService.customer.count.mockResolvedValue(0);
  });

  describe('update', () => {
    it('từ chối tự sửa thông tin qua staff management kể cả với orgadmin', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({
        ...targetActiveUser,
        id: actor.id,
      });

      await expect(
        service.update(actor, actor.id, { email: 'new-email@example.com' }),
      ).rejects.toThrow(
        'Không thể chỉnh sửa hồ sơ của chính mình tại Quản lý nhân viên',
      );

      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
      expect(mockPrismaService.staffAuditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('toggleActive', () => {
    it('vô hiệu hóa user đang giữ 2 hội thoại mở → cả 2 về assignedUserId null + 2 dòng AUTO_UNASSIGN', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(targetActiveUser);
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: false });
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-1' },
        { id: 'conv-2' },
      ]);

      await service.toggleActive(actor, 'staff-1');

      expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-1', 'conv-2'] } },
        data: { assignedUserId: null },
      });
      expect(mockPrismaService.assignmentHistory.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            conversationId: 'conv-1',
            fromUserId: 'staff-1',
            toUserId: null,
            action: 'AUTO_UNASSIGN',
            actorId: 'admin-1',
          }),
          expect.objectContaining({
            conversationId: 'conv-2',
            fromUserId: 'staff-1',
            toUserId: null,
            action: 'AUTO_UNASSIGN',
            actorId: 'admin-1',
          }),
        ],
      });
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledTimes(2);
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-1',
        assignedUserId: null,
      });
    });

    it('không có hội thoại nào đang mở → không gọi updateMany/createMany/emit thừa', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(targetActiveUser);
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: false });
      mockPrismaService.conversation.findMany.mockResolvedValue([]);

      await service.toggleActive(actor, 'staff-1');

      expect(mockPrismaService.conversation.updateMany).not.toHaveBeenCalled();
      expect(mockPrismaService.assignmentHistory.createMany).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitConversationUpdated).not.toHaveBeenCalled();
    });

    it('P2: hội thoại đang khóa KHÔNG bị tự động bỏ gán, chỉ báo alert cho quản lý', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(targetActiveUser);
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: false });
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-open', isLocked: false },
        { id: 'conv-vip', isLocked: true },
      ]);

      await service.toggleActive(actor, 'staff-1');

      // Chỉ hội thoại KHÔNG khóa mới bị bỏ gán.
      expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-open'] } },
        data: { assignedUserId: null },
      });
      expect(mockPrismaService.assignmentHistory.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ conversationId: 'conv-open', action: 'AUTO_UNASSIGN' })],
      });
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledTimes(1);
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-open',
        assignedUserId: null,
      });

      // Hội thoại khóa: không bỏ gán, chỉ báo alert.
      expect(mockInboxGateway.emitUnassignedAlert).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-vip',
        reason: 'locked_holder_deactivated',
        deactivatedUserId: 'staff-1',
      });
    });

    it('kích hoạt lại (isActive: false → true) → KHÔNG chạm vào hội thoại', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({
        ...targetActiveUser,
        isActive: false,
      });
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: true });

      await service.toggleActive(actor, 'staff-1');

      expect(mockPrismaService.conversation.findMany).not.toHaveBeenCalled();
      expect(mockPrismaService.conversation.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('softDelete', () => {
    it('xóa mềm user đang giữ 1 hội thoại mở → hội thoại về assignedUserId null + AUTO_UNASSIGN', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(targetActiveUser);
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: false });
      mockPrismaService.conversation.findMany.mockResolvedValue([{ id: 'conv-9' }]);

      await service.softDelete(actor, 'staff-1');

      expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-9'] } },
        data: { assignedUserId: null },
      });
      expect(mockPrismaService.assignmentHistory.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            conversationId: 'conv-9',
            fromUserId: 'staff-1',
            toUserId: null,
            action: 'AUTO_UNASSIGN',
            actorId: 'admin-1',
          }),
        ],
      });
      expect(mockInboxGateway.emitConversationUpdated).toHaveBeenCalledWith('tenant-1', {
        id: 'conv-9',
        assignedUserId: null,
      });
    });

    it('Manager có thể xóa mềm Staff (đã nới quyền cho single-person shop)', async () => {
      const managerActor = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };
      mockPrismaService.user.findFirst.mockResolvedValue(targetActiveUser);
      mockPrismaService.user.update.mockResolvedValue({ ...targetActiveUser, isActive: false });

      await service.softDelete(managerActor, 'staff-1');

      expect(mockPrismaService.user.update).toHaveBeenCalled();
    });

    it('Manager KHÔNG được xóa mềm Manager khác (BR-04)', async () => {
      const managerActor = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };
      mockPrismaService.user.findFirst.mockResolvedValue({
        ...targetActiveUser,
        id: 'manager-2',
        role: { name: 'manager' },
      });

      await expect(service.softDelete(managerActor, 'manager-2')).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });
  });
});

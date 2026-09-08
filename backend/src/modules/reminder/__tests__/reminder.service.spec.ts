import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReminderService } from '../reminder.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('ReminderService (P2 — Task CRM độc lập / Nhắc việc)', () => {
  let service: ReminderService;

  const mockPrismaService: any = {
    task: {
      create: jest.fn(),
      createMany: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    user: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    customer: {
      findFirst: jest.fn(),
    },
  };

  const staffActor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };
  const managerActor = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReminderService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<ReminderService>(ReminderService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('Staff tạo cho chính mình → assignedUserId = actor.id', async () => {
      mockPrismaService.task.create.mockResolvedValue({ id: 'task-1' });

      await service.create('tenant-1', staffActor, { title: 'Gọi lại khách' });

      expect(mockPrismaService.task.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'Gọi lại khách',
            assignedUserId: 'staff-1',
            createdBy: 'staff-1',
          }),
        }),
      );
    });

    it('Staff cố giao việc cho người khác → ForbiddenException', async () => {
      await expect(
        service.create('tenant-1', staffActor, { title: 'x', assignedUserId: 'staff-2' }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.task.create).not.toHaveBeenCalled();
    });

    it('Manager giao việc cho người khác → OK, kiểm tra assignee tồn tại', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'staff-2' });
      mockPrismaService.task.create.mockResolvedValue({ id: 'task-2' });

      await service.create('tenant-1', managerActor, { title: 'Gửi hợp đồng', assignedUserId: 'staff-2' });

      expect(mockPrismaService.task.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ assignedUserId: 'staff-2' }),
        }),
      );
    });

    it('Manager giao việc cho nhiều nhân viên cụ thể (multi-assignee) → tạo task cho từng người', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([{ id: 'staff-1' }, { id: 'staff-2' }]);
      mockPrismaService.task.create.mockImplementation(({ data }) => Promise.resolve({ id: `task-${data.assignedUserId}`, ...data }));

      const result = await service.create('tenant-1', managerActor, {
        title: 'Kiểm tra tồn kho',
        assignedUserIds: ['staff-1', 'staff-2'],
      });

      expect(mockPrismaService.task.create).toHaveBeenCalledTimes(2);
      expect((result as any).count).toBe(2);
    });

    it('assignee không tồn tại/đã vô hiệu → NotFoundException', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      await expect(
        service.create('tenant-1', managerActor, { title: 'x', assignedUserId: 'ghost' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('createForAll (giao việc cho toàn bộ nhân viên)', () => {
    it('Staff không có quyền broadcast', async () => {
      await expect(
        service.createForAll('tenant-1', staffActor, { title: 'Họp team' }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.task.createMany).not.toHaveBeenCalled();
    });

    it('Manager broadcast → tạo 1 Task riêng cho mỗi nhân viên active (role staff)', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([{ id: 'staff-1' }, { id: 'staff-2' }]);
      mockPrismaService.task.createMany.mockResolvedValue({ count: 2 });

      const result = await service.createForAll('tenant-1', managerActor, { title: 'Họp team' });

      expect(result.count).toBe(2);
      expect(mockPrismaService.task.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ assignedUserId: 'staff-1', title: 'Họp team' }),
          expect.objectContaining({ assignedUserId: 'staff-2', title: 'Họp team' }),
        ],
      });
    });

    it('Không có nhân viên nào active → NotFoundException, không tạo gì', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([]);
      await expect(
        service.createForAll('tenant-1', managerActor, { title: 'Họp team' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.task.createMany).not.toHaveBeenCalled();
    });
  });

  describe('list', () => {
    it('Staff luôn chỉ thấy việc của chính mình dù truyền scope=all', async () => {
      mockPrismaService.task.findMany.mockResolvedValue([]);
      await service.list('tenant-1', staffActor, { scope: 'all' });
      expect(mockPrismaService.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ tenantId: 'tenant-1', assignedUserId: 'staff-1' }),
        }),
      );
    });

    it('Manager scope=all → thấy toàn tenant (không lọc assignedUserId)', async () => {
      mockPrismaService.task.findMany.mockResolvedValue([]);
      await service.list('tenant-1', managerActor, { scope: 'all' });
      expect(mockPrismaService.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 'tenant-1' },
        }),
      );
    });

    it('Manager mặc định (không truyền scope) → chỉ thấy việc của chính mình', async () => {
      mockPrismaService.task.findMany.mockResolvedValue([]);
      await service.list('tenant-1', managerActor, {});
      expect(mockPrismaService.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ tenantId: 'tenant-1', assignedUserId: 'manager-1' }),
        }),
      );
    });
  });

  describe('update / respond / complete / remove', () => {
    it('Staff sửa việc của người khác → ForbiddenException', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-2',
        createdBy: 'staff-2',
        status: 'todo',
      });

      await expect(
        service.update('tenant-1', staffActor, 'task-1', { title: 'Đổi' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('Staff sửa việc của chính mình → OK', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-1',
        createdBy: 'staff-1',
        status: 'todo',
      });
      mockPrismaService.task.update.mockResolvedValue({ id: 'task-1' });

      await service.update('tenant-1', staffActor, 'task-1', { title: 'Đã đổi' });

      expect(mockPrismaService.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'task-1' },
          data: expect.objectContaining({ title: 'Đã đổi' }),
        }),
      );
    });

    it('respond() → cập nhật responseNote và responseAt', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-1',
        createdBy: 'manager-1',
        status: 'todo',
      });
      mockPrismaService.task.update.mockResolvedValue({ id: 'task-1', status: 'doing' });

      await service.respond('tenant-1', staffActor, 'task-1', {
        responseNote: 'Đã tiếp nhận yêu cầu, đang gọi khách',
      });

      expect(mockPrismaService.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'task-1' },
          data: expect.objectContaining({
            responseNote: 'Đã tiếp nhận yêu cầu, đang gọi khách',
            responseAt: expect.any(Date),
            status: 'doing',
          }),
        }),
      );
    });

    it('complete() → status done + completedAt và lưu proofNote + proofImages', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-1',
        createdBy: 'staff-1',
        status: 'doing',
      });
      mockPrismaService.task.update.mockResolvedValue({ id: 'task-1', status: 'done' });

      await service.complete('tenant-1', staffActor, 'task-1', {
        proofNote: 'Đã ký hợp đồng số HĐ-01',
        proofImages: ['https://example.com/proof.png'],
      });

      expect(mockPrismaService.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'task-1' },
          data: expect.objectContaining({
            status: 'done',
            completedAt: expect.any(Date),
            proofNote: 'Đã ký hợp đồng số HĐ-01',
            proofImages: ['https://example.com/proof.png'],
          }),
        }),
      );
    });

    it('Staff không được chuyển việc cho người khác (đổi assignedUserId)', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-1',
        createdBy: 'staff-1',
        status: 'todo',
      });

      await expect(
        service.update('tenant-1', staffActor, 'task-1', { assignedUserId: 'staff-2' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('remove(): không phải người liên quan và không phải manager/orgadmin → ForbiddenException', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-2',
        createdBy: 'staff-2',
        status: 'todo',
      });

      await expect(service.remove('tenant-1', staffActor, 'task-1')).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.task.delete).not.toHaveBeenCalled();
    });

    it('Manager remove() bất kỳ task nào trong tenant → OK', async () => {
      mockPrismaService.task.findFirst.mockResolvedValue({
        id: 'task-1',
        assignedUserId: 'staff-2',
        createdBy: 'staff-2',
        status: 'todo',
      });
      mockPrismaService.task.delete.mockResolvedValue({ id: 'task-1' });

      await service.remove('tenant-1', managerActor, 'task-1');

      expect(mockPrismaService.task.delete).toHaveBeenCalledWith({ where: { id: 'task-1' } });
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { CustomerService } from '../customer.service';
import { PrismaService } from '../../../infra/prisma.service';
import { TagAssignService } from '../../tag/tag-assign.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('CustomerService', () => {
  let service: CustomerService;
  let prisma: PrismaService;

  const mockCustomer = {
    id: 'cust-1',
    tenantId: 'tenant-1',
    channelId: 'channel-1',
    platform: 'zalo',
    remoteId: 'uid-100',
    name: 'Nguyễn Văn A',
    phone: '0987654321',
    avatarUrl: null,
    pipelineStage: 'quoted',
    estimatedValue: 5000000,
    assignedUserId: 'user-1',
    isFriend: true,
    lastContactAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    tags: [],
    notes: [],
    groups: [],
  };

  const mockCustomerGroup = {
    id: 'group-1',
    tenantId: 'tenant-1',
    name: 'Khách VIP',
    description: 'Danh sách khách VIP',
    color: '#086AD8',
    filterCriteria: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    _count: { members: 2 },
  };

  const mockPrismaService: any = {
    customer: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    channel: {
      findMany: jest.fn(),
    },
    conversation: {
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
    },
    customerNote: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      updateMany: jest.fn(),
    },
    customerMergeLog: {
      groupBy: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    customerGroup: {
      findMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    customerTag: {
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    customerGroupMember: {
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn((arg: any) =>
      typeof arg === 'function' ? arg(mockPrismaService) : Promise.all(arg),
    ),
  };

  const mockTagAssignService = {
    assignToCustomer: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: TagAssignService, useValue: mockTagAssignService },
      ],
    }).compile();

    service = module.get<CustomerService>(CustomerService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCustomers', () => {
    it('should return customers list', async () => {
      mockPrismaService.customer.count.mockResolvedValue(1);
      mockPrismaService.customer.findMany.mockResolvedValueOnce([mockCustomer]);
      mockPrismaService.channel.findMany.mockResolvedValue([{ id: 'channel-1', name: 'Zalo Main', platform: 'zalo' }]);

      const result = await service.getCustomers('tenant-1', {});

      expect(result.customers).toHaveLength(1);
      expect(result.customers[0].name).toBe('Nguyễn Văn A');
    });
  });

  describe('getCustomerDetail', () => {
    it('should return customer detail by id', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(mockCustomer);
      mockPrismaService.conversation.findFirst.mockResolvedValue({ id: 'conv-1', remoteId: 'uid-100' });

      const result = await service.getCustomerDetail('tenant-1', 'cust-1');

      expect(result.id).toBe('cust-1');
      expect(result.conversationId).toBe('conv-1');
    });

    it('should throw NotFoundException if customer not found', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(null);

      await expect(service.getCustomerDetail('tenant-1', 'invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('addNote & deleteNote', () => {
    const staffActor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };
    const managerActor = { id: 'manager-1', tenantId: 'tenant-1', role: 'manager' as const };

    it('should add a new note for customer', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(mockCustomer);
      mockPrismaService.customerNote.create.mockResolvedValue({
        id: 'note-1',
        content: 'Khách yêu cầu gửi báo giá mới',
      });

      const note = await service.addNote('tenant-1', 'cust-1', 'user-1', {
        content: 'Khách yêu cầu gửi báo giá mới',
      });

      expect(note.content).toBe('Khách yêu cầu gửi báo giá mới');
    });

    it('should delete a note (owner)', async () => {
      mockPrismaService.customerNote.findFirst.mockResolvedValue({ id: 'note-1', createdBy: 'staff-1' });
      mockPrismaService.customerNote.delete.mockResolvedValue({ id: 'note-1' });

      const res = await service.deleteNote('tenant-1', 'cust-1', 'note-1', staffActor);

      expect(res.success).toBe(true);
      expect(mockPrismaService.customerNote.delete).toHaveBeenCalledWith({ where: { id: 'note-1' } });
    });

    it('manager có thể xóa note của người khác', async () => {
      mockPrismaService.customerNote.findFirst.mockResolvedValue({ id: 'note-1', createdBy: 'staff-99' });
      mockPrismaService.customerNote.delete.mockResolvedValue({ id: 'note-1' });

      const res = await service.deleteNote('tenant-1', 'cust-1', 'note-1', managerActor);

      expect(res.success).toBe(true);
    });

    it('staff không thể xóa note của người khác', async () => {
      mockPrismaService.customerNote.findFirst.mockResolvedValue({ id: 'note-1', createdBy: 'staff-99' });

      await expect(
        service.deleteNote('tenant-1', 'cust-1', 'note-1', staffActor),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrismaService.customerNote.delete).not.toHaveBeenCalled();
    });
  });

  describe('Customer Groups (Audience Groups)', () => {
    it('should return customer groups', async () => {
      mockPrismaService.customerGroup.findMany.mockResolvedValue([mockCustomerGroup]);

      const groups = await service.getCustomerGroups('tenant-1');

      expect(groups).toHaveLength(1);
      expect(groups[0].name).toBe('Khách VIP');
      expect(groups[0].count).toBe(2);
    });

    it('should create customer group', async () => {
      mockPrismaService.customer.findMany.mockResolvedValue([{ id: 'cust-1' }]);
      mockPrismaService.customerGroup.create.mockResolvedValue({
        ...mockCustomerGroup,
        name: 'Khách Đã Báo Giá',
      });

      const group = await service.createCustomerGroup('tenant-1', {
        name: 'Khách Đã Báo Giá',
        pipelineStage: 'quoted',
      });

      expect(group.name).toBe('Khách Đã Báo Giá');
    });
  });

  describe('Gộp khách hàng đa kênh (P2)', () => {
    const orgadmin = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
    const staffActor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };

    describe('findDuplicateCandidates', () => {
      it('khách không có SĐT → trả mảng rỗng, không query gì thêm', async () => {
        mockPrismaService.customer.findFirst.mockResolvedValue({ id: 'cust-1', phone: null });

        const result = await service.findDuplicateCandidates('tenant-1', 'cust-1');

        expect(result).toEqual([]);
        expect(mockPrismaService.customer.findMany).not.toHaveBeenCalled();
      });

      it('có SĐT → tìm khách khác cùng SĐT, khác id, chưa xóa', async () => {
        mockPrismaService.customer.findFirst.mockResolvedValue({ id: 'cust-1', phone: '0987654321' });
        mockPrismaService.customer.findMany.mockResolvedValue([{ id: 'cust-2', phone: '0987654321' }]);

        const result = await service.findDuplicateCandidates('tenant-1', 'cust-1');

        expect(result).toHaveLength(1);
        expect(mockPrismaService.customer.findMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              tenantId: 'tenant-1',
              phone: '0987654321',
              id: { not: 'cust-1' },
              isDeleted: false,
            }),
          }),
        );
      });
    });

    describe('mergeCustomers', () => {
      it('Staff không có quyền gộp', async () => {
        await expect(
          service.mergeCustomers('tenant-1', staffActor, 'cust-1', 'cust-2'),
        ).rejects.toThrow(ForbiddenException);
      });

      it('gộp chính nó với chính nó → ForbiddenException', async () => {
        await expect(
          service.mergeCustomers('tenant-1', orgadmin, 'cust-1', 'cust-1'),
        ).rejects.toThrow(ForbiddenException);
      });

      it('1 trong 2 khách không tồn tại → NotFoundException', async () => {
        mockPrismaService.customer.findFirst
          .mockResolvedValueOnce({ id: 'cust-1', tagIds: [] })
          .mockResolvedValueOnce(null);

        await expect(
          service.mergeCustomers('tenant-1', orgadmin, 'cust-1', 'cust-2'),
        ).rejects.toThrow(NotFoundException);
      });

      it('gộp thành công: chuyển hội thoại/ghi chú, dedupe nhãn trùng, xóa mềm khách phụ', async () => {
        mockPrismaService.customer.findFirst
          .mockResolvedValueOnce({ id: 'cust-1', tagIds: [1, 2] }) // primary
          .mockResolvedValueOnce({ id: 'cust-2', tagIds: [2, 3] }); // secondary
        mockPrismaService.customerTag.findMany
          .mockResolvedValueOnce([{ tagId: 2 }]) // primary đang có tag 2
          .mockResolvedValueOnce([
            { id: 100, tagId: 2 }, // trùng với primary → phải xóa
            { id: 101, tagId: 3 }, // mới → phải chuyển
          ]);
        mockPrismaService.customerGroupMember.findMany
          .mockResolvedValueOnce([]) // primary chưa ở nhóm nào
          .mockResolvedValueOnce([{ id: 200, groupId: 'group-1' }]); // secondary ở group-1 → chuyển

        const result = await service.mergeCustomers('tenant-1', orgadmin, 'cust-1', 'cust-2');

        expect(result).toEqual({ id: 'cust-1' });
        expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith({
          where: { customerId: 'cust-2' },
          data: { customerId: 'cust-1' },
        });
        expect(mockPrismaService.customerNote.updateMany).toHaveBeenCalledWith({
          where: { customerId: 'cust-2' },
          data: { customerId: 'cust-1' },
        });
        // Tag trùng (id 100) bị xóa, tag mới (id 101) được chuyển sang primary.
        expect(mockPrismaService.customerTag.deleteMany).toHaveBeenCalledWith({ where: { id: { in: [100] } } });
        expect(mockPrismaService.customerTag.updateMany).toHaveBeenCalledWith({
          where: { id: { in: [101] } },
          data: { customerId: 'cust-1' },
        });
        expect(mockPrismaService.customerGroupMember.updateMany).toHaveBeenCalledWith({
          where: { id: { in: [200] } },
          data: { customerId: 'cust-1' },
        });
        // tagIds[] cache gộp lại không trùng lặp.
        expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
          where: { id: 'cust-1' },
          data: { tagIds: expect.arrayContaining([1, 2, 3]) },
        });
        expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
          where: { id: 'cust-2' },
          data: { isDeleted: true, deletedAt: expect.any(Date) },
        });
      });
    });
  });
});

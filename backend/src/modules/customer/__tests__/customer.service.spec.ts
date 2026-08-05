import { Test, TestingModule } from '@nestjs/testing';
import { CustomerService } from '../customer.service';
import { PrismaService } from '../../../infra/prisma.service';
import { NotFoundException } from '@nestjs/common';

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

  const mockPrismaService = {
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
    },
    customerNote: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    customerGroup: {
      findMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerService,
        { provide: PrismaService, useValue: mockPrismaService },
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
    it('should return customers list and countsByStage', async () => {
      mockPrismaService.customer.count.mockResolvedValue(1);
      mockPrismaService.customer.findMany.mockResolvedValueOnce([mockCustomer]); // for paginated list
      mockPrismaService.customer.findMany.mockResolvedValueOnce([{ id: 'cust-1', pipelineStage: 'quoted' }]); // for counts
      mockPrismaService.channel.findMany.mockResolvedValue([{ id: 'channel-1', name: 'Zalo Main', platform: 'zalo' }]);

      const result = await service.getCustomers('tenant-1', {});

      expect(result.customers).toHaveLength(1);
      expect(result.customers[0].name).toBe('Nguyễn Văn A');
      expect(result.countsByStage.quoted).toBe(1);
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

    it('should delete a note', async () => {
      mockPrismaService.customerNote.deleteMany.mockResolvedValue({ count: 1 });

      const res = await service.deleteNote('tenant-1', 'cust-1', 'note-1');

      expect(res.success).toBe(true);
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
});

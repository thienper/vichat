import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { OrderService } from '../order.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('OrderService', () => {
  let service: OrderService;

  const mockPrismaService = {
    order: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      groupBy: jest.fn(),
      aggregate: jest.fn(),
    },
    customer: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrderService>(OrderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateOrderCode', () => {
    it('should generate a code with prefix DH-', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);
      const code = await service.generateOrderCode('tenant-1');
      expect(code).toMatch(/^DH-\d{6}$/);
    });
  });

  describe('findAll', () => {
    it('should return paginated orders with total count', async () => {
      const mockOrders = [
        { id: 'o-1', orderCode: 'DH-123456', customerName: 'Anh Thiện' },
      ];
      mockPrismaService.order.findMany.mockResolvedValue(mockOrders);
      mockPrismaService.order.count.mockResolvedValue(1);

      const result = await service.findAll('tenant-1', { page: 1, limit: 10 });
      expect(result.items).toEqual(mockOrders);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
      expect(mockPrismaService.order.findMany).toHaveBeenCalled();
    });

    it('should filter by search keyword and status', async () => {
      mockPrismaService.order.findMany.mockResolvedValue([]);
      mockPrismaService.order.count.mockResolvedValue(0);

      await service.findAll('tenant-1', { search: '0974', status: 'PENDING' });
      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tenantId: 'tenant-1',
            status: 'PENDING',
          }),
        }),
      );
    });
  });

  describe('getStats', () => {
    it('should return order metrics and aggregate total revenue', async () => {
      mockPrismaService.order.groupBy.mockResolvedValue([
        { status: 'PENDING', _count: { id: 3 } },
        { status: 'PROCESSING', _count: { id: 2 } },
        { status: 'SHIPPING', _count: { id: 1 } },
        { status: 'COMPLETED', _count: { id: 4 } },
      ]);
      mockPrismaService.order.count
        .mockResolvedValueOnce(10) // totalCount
        .mockResolvedValueOnce(5); // aiCount
      mockPrismaService.order.aggregate.mockResolvedValue({
        _sum: { finalAmount: 350000 },
      });

      const stats = await service.getStats('tenant-1');
      expect(stats.total).toBe(10);
      expect(stats.pending).toBe(3);
      expect(stats.completed).toBe(4);
      expect(stats.aiOrders).toBe(5);
      expect(stats.totalRevenue).toBe(350000);
    });
  });

  describe('findOne', () => {
    it('should return order if found', async () => {
      const mockOrder = { id: 'order-1', tenantId: 'tenant-1', orderCode: 'DH-123456' };
      mockPrismaService.order.findFirst.mockResolvedValue(mockOrder);

      const res = await service.findOne('tenant-1', 'order-1');
      expect(res).toEqual(mockOrder);
    });

    it('should throw NotFoundException if order does not exist', async () => {
      mockPrismaService.order.findFirst.mockResolvedValue(null);

      await expect(service.findOne('tenant-1', 'order-999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create (Staff Manual Order)', () => {
    it('should create order successfully', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      const createdOrder = {
        id: 'order-created-1',
        orderCode: 'DH-123456',
        status: 'PENDING',
        source: 'STAFF',
        totalAmount: 500000,
        finalAmount: 500000,
      };
      mockPrismaService.order.create.mockResolvedValue(createdOrder);

      const res = await service.create('tenant-1', 'user-1', {
        customerName: 'Nguyễn Văn A',
        customerPhone: '0901234567',
        customerAddress: '123 Cầu Giấy, HN',
        items: [
          {
            productCode: 'TP-01',
            productName: 'Áo thun',
            price: 500000,
            quantity: 1,
          },
        ],
      });

      expect(res).toEqual(createdOrder);
      expect(mockPrismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            source: 'STAFF',
            status: 'PENDING',
            totalAmount: 500000,
            finalAmount: 500000,
          }),
        }),
      );
    });
  });

  describe('createFromAi', () => {
    it('should create order with source AI and status PENDING', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);
      mockPrismaService.customer.findFirst.mockResolvedValue({ id: 'cust-1' });

      const createdOrder = {
        id: 'order-ai-1',
        orderCode: 'DH-654321',
        status: 'PENDING',
        source: 'AI',
        totalAmount: 1290000,
        finalAmount: 1290000,
      };
      mockPrismaService.order.create.mockResolvedValue(createdOrder);

      const res = await service.createFromAi('tenant-1', {
        customerName: 'Anh Thiện',
        customerPhone: '0974122850',
        customerAddress: 'TP.HCM',
        productCode: 'TP-PB-002',
        productName: 'THIENPER PowerBank P20',
        price: 1290000,
        quantity: 1,
      });

      expect(res).toEqual(createdOrder);
      expect(mockPrismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            source: 'AI',
            status: 'PENDING',
            customerName: 'Anh Thiện',
          }),
        }),
      );

      // Chống trùng đơn: trả lại đơn AI vừa tạo cho cùng hội thoại/SĐT/sản phẩm
      const dedupParams = {
        customerName: 'Thiện',
        customerPhone: '09876166552',
        customerAddress: 'Hồ Chí Minh',
        productCode: 'TP-PH-004',
        productName: 'Gamer G9',
        price: 14990000,
        conversationId: 'conv-1',
      };
      const existing = { id: 'o-1', orderCode: 'DH-111111', items: [{ productCode: 'TP-PH-004' }] };
      mockPrismaService.order.findFirst.mockResolvedValueOnce(existing);
      mockPrismaService.order.create.mockClear();

      const dedupRes = await service.createFromAi('tenant-1', dedupParams);
      expect(dedupRes).toBe(existing);
      expect(mockPrismaService.order.create).not.toHaveBeenCalled();

      // Vẫn tạo đơn mới nếu đơn gần nhất là sản phẩm khác
      mockPrismaService.order.findFirst.mockResolvedValueOnce({
        id: 'o-1',
        orderCode: 'DH-111111',
        items: [{ productCode: 'OTHER' }],
      });
      mockPrismaService.order.findUnique.mockResolvedValue(null);
      mockPrismaService.order.create.mockResolvedValue({ id: 'o-2', orderCode: 'DH-222222' });

      const newRes = await service.createFromAi('tenant-1', dedupParams);
      expect(newRes).toEqual({ id: 'o-2', orderCode: 'DH-222222' });
    });
  });

  describe('updateStatus', () => {
    it('should update status successfully', async () => {
      const existing = { id: 'o-1', tenantId: 'tenant-1', status: 'PENDING' };
      mockPrismaService.order.findFirst.mockResolvedValue(existing);
      mockPrismaService.order.update.mockResolvedValue({ ...existing, status: 'PROCESSING' });

      const res = await service.updateStatus('tenant-1', 'o-1', 'user-1', { status: 'PROCESSING' });
      expect(res.status).toBe('PROCESSING');
      expect(mockPrismaService.order.update).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should delete order successfully', async () => {
      const existing = { id: 'o-1', tenantId: 'tenant-1', orderCode: 'DH-123456' };
      mockPrismaService.order.findFirst.mockResolvedValue(existing);
      mockPrismaService.order.delete.mockResolvedValue(existing);

      const res = await service.delete('tenant-1', 'o-1');
      expect(res.success).toBe(true);
      expect(mockPrismaService.order.delete).toHaveBeenCalledWith({ where: { id: 'o-1' } });
    });
  });
});

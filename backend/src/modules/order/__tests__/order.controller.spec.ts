import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from '../order.controller';
import { OrderService } from '../order.service';

describe('OrderController', () => {
  let controller: OrderController;
  let service: OrderService;

  const mockOrderService = {
    findAll: jest.fn(),
    getStats: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    updateStatus: jest.fn(),
    delete: jest.fn(),
  };

  const tenantId = 'tenant-1';
  const userId = 'user-1';

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [
        {
          provide: OrderService,
          useValue: mockOrderService,
        },
      ],
    }).compile();

    controller = module.get<OrderController>(OrderController);
    service = module.get<OrderService>(OrderService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service.findAll with tenantId and query', async () => {
      const mockResult = { items: [], total: 0, page: 1, limit: 10, totalPages: 0 };
      mockOrderService.findAll.mockResolvedValue(mockResult);

      const query = { page: 1, limit: 10 };
      const res = await controller.findAll(tenantId, query);
      expect(res).toEqual(mockResult);
      expect(mockOrderService.findAll).toHaveBeenCalledWith('tenant-1', query);
    });
  });

  describe('getStats', () => {
    it('should return stats for tenant', async () => {
      const stats = { total: 10, pending: 3, processing: 2, shipping: 1, completed: 4, cancelled: 0, totalRevenue: 1000000 };
      mockOrderService.getStats.mockResolvedValue(stats);

      const res = await controller.getStats(tenantId);
      expect(res).toEqual(stats);
      expect(mockOrderService.getStats).toHaveBeenCalledWith('tenant-1');
    });
  });

  describe('findOne', () => {
    it('should return single order', async () => {
      const order = { id: 'order-1', orderCode: 'DH-123456' };
      mockOrderService.findOne.mockResolvedValue(order);

      const res = await controller.findOne(tenantId, 'order-1');
      expect(res).toEqual(order);
      expect(mockOrderService.findOne).toHaveBeenCalledWith('tenant-1', 'order-1');
    });
  });

  describe('create', () => {
    it('should call service.create with dto, tenantId and userId', async () => {
      const dto = {
        customerName: 'Test',
        customerPhone: '0974122850',
        items: [{ productCode: 'P1', productName: 'Item 1', price: 100, quantity: 1 }],
      };
      const created = { id: 'o-1', ...dto };
      mockOrderService.create.mockResolvedValue(created);

      const res = await controller.create(tenantId, userId, dto as any);
      expect(res).toEqual(created);
      expect(mockOrderService.create).toHaveBeenCalledWith('tenant-1', 'user-1', dto);
    });
  });

  describe('updateStatus', () => {
    it('should call service.updateStatus', async () => {
      const updated = { id: 'o-1', status: 'PROCESSING' };
      mockOrderService.updateStatus.mockResolvedValue(updated);

      const res = await controller.updateStatus(tenantId, 'o-1', userId, { status: 'PROCESSING' });
      expect(res).toEqual(updated);
      expect(mockOrderService.updateStatus).toHaveBeenCalledWith('tenant-1', 'o-1', 'user-1', { status: 'PROCESSING' });
    });
  });

  describe('remove', () => {
    it('should call service.delete', async () => {
      mockOrderService.delete.mockResolvedValue({ success: true, message: 'Deleted' });

      const res = await controller.remove(tenantId, 'o-1');
      expect(res.success).toBe(true);
      expect(mockOrderService.delete).toHaveBeenCalledWith('tenant-1', 'o-1');
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { OrderStatusTool } from '../engine/tools/order-status.tool';
import { PrismaService } from '../../../infra/prisma.service';

describe('OrderStatusTool', () => {
  let tool: OrderStatusTool;

  const mockPrismaService = {
    order: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderStatusTool,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    tool = module.get<OrderStatusTool>(OrderStatusTool);
  });

  const sampleOrder = {
    orderCode: 'DH-716647',
    status: 'PROCESSING',
    paymentMethod: 'COD',
    paymentStatus: 'UNPAID',
    finalAmount: 690000,
    customerName: 'Thiện',
    customerPhone: '0974122850',
    customerAddress: '497/73/11 Phan Văn Trị, Gò Vấp',
    conversationId: 'conv-1',
    customerId: 'cust-1',
    items: [{ productCode: 'TP-PB-001', productName: 'PowerBank P10 10000', quantity: 1 }],
    createdAt: new Date('2026-11-24T16:14:00.000Z'),
    updatedAt: new Date('2026-11-24T16:15:00.000Z'),
  };

  it('should return latest orders for current conversation when no orderCode is given', async () => {
    mockPrismaService.order.findMany.mockResolvedValue([sampleOrder]);

    const res = await tool.execute('tenant-1', {}, { conversationId: 'conv-1', customerId: 'cust-1' });

    expect(res.success).toBe(true);
    expect(res.found).toBe(true);
    expect(res.orders).toHaveLength(1);
    expect(res.orders[0].orderCode).toBe('DH-716647');
    expect(res.orders[0].statusLabel).toContain('Đang chuẩn bị & đóng gói');
    expect(res.summaryForLLM).toContain('DH-716647');
    expect(res.summaryForLLM).toContain('PowerBank P10 10000');
  });

  it('should return order when explicit orderCode belongs to the current customer', async () => {
    mockPrismaService.order.findFirst.mockResolvedValue(sampleOrder);

    const res = await tool.execute(
      'tenant-1',
      { orderCode: 'dh-716647' },
      { conversationId: 'conv-1', customerId: 'cust-1' },
    );

    expect(res.found).toBe(true);
    expect(res.orders[0].orderCode).toBe('DH-716647');
  });

  it('should require phone verification when explicit orderCode belongs to another customer (privacy guard)', async () => {
    mockPrismaService.order.findFirst.mockResolvedValue(sampleOrder);

    const res = await tool.execute(
      'tenant-1',
      { orderCode: 'DH-716647' },
      { conversationId: 'conv-other', customerId: 'cust-other' },
    );

    expect(res.found).toBe(false);
    expect(res.requiresVerification).toBe(true);
    expect(res.orders).toEqual([]);
    expect(res.summaryForLLM).toContain('xác minh');
  });

  it('should allow lookup by explicit orderCode when customerPhone matches', async () => {
    mockPrismaService.order.findFirst.mockResolvedValue(sampleOrder);

    const res = await tool.execute(
      'tenant-1',
      { orderCode: 'DH-716647', customerPhone: '0974 122 850' },
      { conversationId: 'conv-other', customerId: 'cust-other' },
    );

    expect(res.found).toBe(true);
    expect(res.orders[0].orderCode).toBe('DH-716647');
  });

  it('should return helpful message when no orders exist for customer', async () => {
    mockPrismaService.order.findMany.mockResolvedValue([]);

    const res = await tool.execute('tenant-1', {}, { conversationId: 'conv-empty' });

    expect(res.success).toBe(true);
    expect(res.found).toBe(false);
    expect(res.summaryForLLM).toContain('mã đơn hàng');
  });
});

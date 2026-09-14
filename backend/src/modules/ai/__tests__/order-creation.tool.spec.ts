import { Test, TestingModule } from '@nestjs/testing';
import { OrderCreationTool } from '../engine/tools/order-creation.tool';
import { OrderService } from '../../order/order.service';

describe('OrderCreationTool', () => {
  let tool: OrderCreationTool;

  const mockOrderService = {
    createFromAi: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderCreationTool,
        {
          provide: OrderService,
          useValue: mockOrderService,
        },
      ],
    }).compile();

    tool = module.get<OrderCreationTool>(OrderCreationTool);
  });

  it('should be defined and return valid tool declaration', () => {
    expect(tool).toBeDefined();
    const decl = tool.getToolDeclaration();
    expect(decl.name).toBe('create_order');
    expect(decl.parameters.properties).toHaveProperty('customerName');
    expect(decl.parameters.properties).toHaveProperty('customerPhone');
    expect(decl.parameters.properties).toHaveProperty('productName');
    expect(decl.parameters.properties).toHaveProperty('price');
  });

  it('should execute order creation successfully', async () => {
    mockOrderService.createFromAi.mockResolvedValue({
      id: 'order-123',
      orderCode: 'ORD-AI-20260914-0001',
      customerName: 'Anh Thiện',
      finalAmount: 1290000,
    });

    const result = await tool.execute(
      'tenant-1',
      {
        customerName: 'Anh Thiện',
        customerPhone: '0974122850',
        customerAddress: 'TP. Hồ Chí Minh',
        productCode: 'TP-PB-002',
        productName: 'THIENPER PowerBank P20 20000 65W',
        price: 1290000,
        quantity: 1,
      },
      {
        conversationId: 'conv-1',
        channelId: 'channel-1',
        customerId: 'cust-1',
      },
    );

    expect(result.success).toBe(true);
    expect(result.orderCode).toBe('ORD-AI-20260914-0001');
    expect(result.totalAmount).toBe(1290000);
    expect(mockOrderService.createFromAi).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({
        customerName: 'Anh Thiện',
        customerPhone: '0974122850',
        conversationId: 'conv-1',
      }),
    );
  });

  it('should handle errors gracefully without throwing', async () => {
    mockOrderService.createFromAi.mockRejectedValue(new Error('Database timeout'));

    const result = await tool.execute('tenant-1', {
      customerName: 'Anh Thiện',
      customerPhone: '0974122850',
      productCode: 'TP-01',
      productName: 'Item',
      price: 1000,
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('Database timeout');
  });
});

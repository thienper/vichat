import { Injectable, Logger } from '@nestjs/common';
import { OrderService } from '../../../order/order.service';

export interface CreateOrderToolParams {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  productCode: string;
  productName: string;
  price: number;
  quantity?: number;
  paymentMethod?: string;
  note?: string;
}

export interface OrderCreationToolResult {
  success: boolean;
  orderCode?: string;
  customerName?: string;
  productName?: string;
  totalAmount?: number;
  message: string;
  order?: any;
}

@Injectable()
export class OrderCreationTool {
  private readonly logger = new Logger(OrderCreationTool.name);

  constructor(private readonly orderService: OrderService) {}

  getToolDeclaration() {
    return {
      name: 'create_order',
      description:
        'Tạo và lưu đơn hàng vào hệ thống khi khách hàng đã xác nhận đặt mua sản phẩm cụ thể và cung cấp thông tin liên hệ (Tên, Số điện thoại, Địa chỉ nhận hàng, Tên/Mã sản phẩm). BẮT BUỘC gọi công cụ này để lưu đơn vào hệ thống khi khách chốt mua hàng.',
      parameters: {
        type: 'object',
        properties: {
          customerName: {
            type: 'string',
            description: 'Họ tên người nhận hàng (ví dụ: "Anh Thiện", "Nguyễn Văn A")',
          },
          customerPhone: {
            type: 'string',
            description: 'Số điện thoại người nhận hàng (ví dụ: "0974122850")',
          },
          customerAddress: {
            type: 'string',
            description: 'Địa chỉ giao hàng (số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố)',
          },
          productCode: {
            type: 'string',
            description: 'Mã sản phẩm khách chọn mua (ví dụ: "TP-PH-004", "SP001")',
          },
          productName: {
            type: 'string',
            description: 'Tên đầy đủ của sản phẩm khách chọn mua',
          },
          price: {
            type: 'number',
            description: 'Đơn giá của sản phẩm (VND)',
          },
          quantity: {
            type: 'number',
            description: 'Số lượng mua (mặc định là 1)',
          },
          paymentMethod: {
            type: 'string',
            description: 'Phương thức thanh toán: COD (tiền mặt khi nhận), CHUYEN_KHOAN (chuyển khoản ngân hàng)',
          },
          note: {
            type: 'string',
            description: 'Ghi chú thêm về đơn hàng hoặc yêu cầu của khách nếu có',
          },
        },
        required: ['customerName', 'customerPhone', 'productName', 'price'],
      },
    };
  }

  async execute(
    tenantId: string,
    params: CreateOrderToolParams,
    context?: {
      channelId?: string;
      conversationId?: string;
      customerId?: string;
      imageUrl?: string;
    },
  ): Promise<OrderCreationToolResult> {
    try {
      this.logger.log(
        `AI is creating order for tenant ${tenantId}: ${params.customerName} - ${params.customerPhone} - Product: ${params.productName} (${params.price}đ)`,
      );

      const order = await this.orderService.createFromAi(tenantId, {
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        customerAddress: params.customerAddress,
        productCode: params.productCode || 'SP-ORDER',
        productName: params.productName,
        price: Number(params.price) || 0,
        quantity: Number(params.quantity) || 1,
        paymentMethod: params.paymentMethod || 'COD',
        note: params.note,
        channelId: context?.channelId,
        conversationId: context?.conversationId,
        customerId: context?.customerId,
        imageUrl: context?.imageUrl,
      });

      return {
        success: true,
        orderCode: order.orderCode,
        customerName: order.customerName,
        productName: params.productName,
        totalAmount: order.finalAmount,
        message: `Đã tạo đơn hàng thành công vào hệ thống với mã đơn [${order.orderCode}].`,
        order,
      };
    } catch (err: any) {
      this.logger.error(`Failed to create order from AI tool: ${err?.message}`, err?.stack);
      return {
        success: false,
        message: `Lỗi khi lưu đơn hàng: ${err?.message || 'Không thể tạo đơn hàng'}`,
      };
    }
  }
}
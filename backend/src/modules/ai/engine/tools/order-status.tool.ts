import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infra/prisma.service';

export interface CheckOrderStatusToolParams {
  orderCode?: string;
  customerPhone?: string;
}

export interface OrderStatusItemSummary {
  orderCode: string;
  status: string;
  statusLabel: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentStatusLabel: string;
  finalAmount: number;
  customerName: string;
  customerAddress: string | null;
  itemsSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusToolResult {
  success: boolean;
  found: boolean;
  requiresVerification?: boolean;
  orders: OrderStatusItemSummary[];
  summaryForLLM: string;
}

const ORDER_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: 'Chờ xác nhận (mới tạo, nhân viên chuẩn bị duyệt đơn)',
  PROCESSING: 'Đang chuẩn bị & đóng gói hàng',
  SHIPPING: 'Đang giao hàng (đã bàn giao đơn vị vận chuyển)',
  COMPLETED: 'Đã giao thành công',
  CANCELLED: 'Đã hủy',
};

const PAYMENT_METHOD_LABELS: Readonly<Record<string, string>> = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  CASH: 'Tiền mặt',
};

interface StoredOrderItem {
  productName?: string;
  productCode?: string;
  quantity?: number;
}

@Injectable()
export class OrderStatusTool {
  private readonly logger = new Logger(OrderStatusTool.name);

  constructor(private readonly prisma: PrismaService) {}

  getToolDeclaration() {
    return {
      name: 'check_order_status',
      description:
        'Tra cứu trạng thái đơn hàng thực tế của chính khách hàng trong hệ thống (chờ xác nhận, đang đóng gói, đang giao, đã giao, đã hủy, trạng thái thanh toán). BẮT BUỘC gọi công cụ này khi khách hỏi về tình trạng đơn hàng ("đơn tới đâu rồi", "đơn giao chưa", "kiểm tra đơn DH-...").',
      parameters: {
        type: 'object',
        properties: {
          orderCode: {
            type: 'string',
            description: 'Mã đơn hàng nếu khách có nhắc đến (ví dụ: "DH-716647"). Không bắt buộc nếu khách hỏi đơn gần nhất của mình.',
          },
          customerPhone: {
            type: 'string',
            description: 'Số điện thoại đặt hàng nếu khách cung cấp để tra cứu hoặc xác minh đơn.',
          },
        },
      },
    };
  }

  private normalizePhone(phone?: string | null): string {
    if (!phone) return '';
    return phone.replace(/[\s.\-()]/g, '').trim();
  }

  private formatItemsSummary(rawItems: unknown): string {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return 'Không rõ sản phẩm';
    }
    return (rawItems as StoredOrderItem[])
      .map((item) => {
        const name = item.productName || item.productCode || 'Sản phẩm';
        const qty = item.quantity && item.quantity > 1 ? ` x${item.quantity}` : '';
        return `${name}${qty}`;
      })
      .join(', ');
  }

  private formatDateVi(date: Date): string {
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  private mapOrderToSummary(order: {
    orderCode: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    finalAmount: number;
    customerName: string;
    customerAddress: string | null;
    items: unknown;
    createdAt: Date;
    updatedAt: Date;
  }): OrderStatusItemSummary {
    const statusKey = (order.status || 'PENDING').toUpperCase();
    const statusLabel = ORDER_STATUS_LABELS[statusKey] || order.status;
    const paymentStatusLabel =
      (order.paymentStatus || '').toUpperCase() === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán';
    const paymentMethodLabel =
      PAYMENT_METHOD_LABELS[(order.paymentMethod || 'COD').toUpperCase()] || order.paymentMethod;

    return {
      orderCode: order.orderCode,
      status: statusKey,
      statusLabel,
      paymentMethod: paymentMethodLabel,
      paymentStatus: (order.paymentStatus || 'UNPAID').toUpperCase(),
      paymentStatusLabel,
      finalAmount: order.finalAmount,
      customerName: order.customerName,
      customerAddress: order.customerAddress,
      itemsSummary: this.formatItemsSummary(order.items),
      createdAt: this.formatDateVi(order.createdAt),
      updatedAt: this.formatDateVi(order.updatedAt),
    };
  }

  async execute(
    tenantId: string,
    params: CheckOrderStatusToolParams,
    context?: {
      conversationId?: string;
      customerId?: string;
    },
  ): Promise<OrderStatusToolResult> {
    try {
      const normalizedCode = params.orderCode?.trim().toUpperCase() || '';
      const cleanPhone = this.normalizePhone(params.customerPhone);
      const conversationId = context?.conversationId?.trim() || '';
      const customerId = context?.customerId?.trim() || '';

      const orderSelect = {
        orderCode: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        finalAmount: true,
        customerName: true,
        customerPhone: true,
        customerAddress: true,
        conversationId: true,
        customerId: true,
        items: true,
        createdAt: true,
        updatedAt: true,
      } as const;

      // Trường hợp 1: Khách cung cấp đích danh mã đơn DH-XXXXXX
      if (normalizedCode) {
        const order = await this.prisma.order.findFirst({
          where: {
            tenantId,
            orderCode: { equals: normalizedCode, mode: 'insensitive' },
          },
          select: orderSelect,
        });

        if (!order) {
          return {
            success: true,
            found: false,
            orders: [],
            summaryForLLM: `Không tìm thấy đơn hàng mang mã [${normalizedCode}] trong hệ thống. Hãy báo khách kiểm tra lại mã đơn hoặc cung cấp SĐT đặt hàng để em kiểm tra lại ạ.`,
          };
        }

        // Bảo mật: xác minh đơn thuộc đúng khách đang chat hoặc khớp SĐT
        const matchesConversation = Boolean(conversationId && order.conversationId === conversationId);
        const matchesCustomer = Boolean(customerId && order.customerId === customerId);
        const orderPhone = this.normalizePhone(order.customerPhone);
        const matchesPhone = Boolean(cleanPhone && orderPhone && orderPhone.endsWith(cleanPhone.slice(-9)));

        if (!matchesConversation && !matchesCustomer && !matchesPhone) {
          return {
            success: true,
            found: false,
            requiresVerification: true,
            orders: [],
            summaryForLLM: `Tìm thấy mã đơn [${normalizedCode}] nhưng chưa xác minh được chủ đơn. Hãy lịch sự xin khách số điện thoại đặt hàng để xác minh bảo mật trước khi báo chi tiết đơn.`,
          };
        }

        const mapped = this.mapOrderToSummary(order);
        return {
          success: true,
          found: true,
          orders: [mapped],
          summaryForLLM: this.buildLlmSummary([mapped]),
        };
      }

      // Trường hợp 2: Khách hỏi chung "Đơn hàng tôi tới đâu rồi" → tra đơn gần nhất của chính khách
      const ownerConditions: Array<Record<string, unknown>> = [];
      if (conversationId) ownerConditions.push({ conversationId });
      if (customerId) ownerConditions.push({ customerId });
      if (cleanPhone.length >= 9) {
        ownerConditions.push({ customerPhone: { contains: cleanPhone.slice(-9) } });
      }

      if (ownerConditions.length === 0) {
        return {
          success: true,
          found: false,
          orders: [],
          summaryForLLM:
            'Chưa có mã đơn hoặc SĐT để tra cứu. Hãy hỏi khách mã đơn hàng (vd: DH-...) hoặc số điện thoại đặt hàng để kiểm tra ngay.',
        };
      }

      const orders = await this.prisma.order.findMany({
        where: {
          tenantId,
          OR: ownerConditions,
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: orderSelect,
      });

      if (orders.length === 0) {
        return {
          success: true,
          found: false,
          orders: [],
          summaryForLLM:
            'Không tìm thấy đơn hàng nào gắn với hội thoại/khách hàng này. Hãy lịch sự hỏi khách mã đơn hàng (DH-...) hoặc SĐT đặt hàng để kiểm tra chính xác.',
        };
      }

      const mappedOrders = orders.map((o) => this.mapOrderToSummary(o));
      this.logger.log(
        `[OrderStatusTool] Found ${mappedOrders.length} order(s) for tenant=${tenantId}: ${mappedOrders.map((o) => `${o.orderCode}(${o.status})`).join(', ')}`,
      );

      return {
        success: true,
        found: true,
        orders: mappedOrders,
        summaryForLLM: this.buildLlmSummary(mappedOrders),
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to check order status: ${msg}`);
      return {
        success: false,
        found: false,
        orders: [],
        summaryForLLM: `Hệ thống tạm thời không truy xuất được trạng thái đơn hàng (${msg}). Hãy chuyển nhân viên phụ trách kiểm tra giúp khách và gắn [NEED_HANDOVER].`,
      };
    }
  }

  private buildLlmSummary(orders: OrderStatusItemSummary[]): string {
    const lines = orders.map((o, idx) => {
      const amountStr = `${o.finalAmount.toLocaleString('vi-VN')}đ`;
      return (
        `${idx + 1}. Mã đơn: ${o.orderCode} | Trạng thái: ${o.statusLabel} (${o.status}) | ` +
        `Sản phẩm: ${o.itemsSummary} | Tổng tiền: ${amountStr} | ` +
        `Thanh toán: ${o.paymentStatusLabel} (${o.paymentMethod}) | ` +
        `Địa chỉ: ${o.customerAddress || 'Chưa cập nhật'} | ` +
        `Đặt lúc: ${o.createdAt} | Cập nhật lúc: ${o.updatedAt}`
      );
    });

    return (
      `Kết quả tra cứu đơn hàng thực tế của khách trong hệ thống (${orders.length} đơn gần nhất):\n${lines.join('\n')}\n` +
      `[HƯỚNG DẪN]: Báo ngắn gọn, chính xác trạng thái thực tế của đơn hàng cho khách. KHÔNG tự bịa thêm vị trí shipper/mã vận đơn nếu hệ thống chưa có. Nếu khách hỏi chi tiết vận chuyển ngoài trạng thái trên, có thể báo sẽ nhờ nhân viên kiểm tra vận đơn và gắn [NEED_HANDOVER].`
    );
  }
}

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateOrderDto, OrderItemDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderQueryDto } from './dto/order-query.dto';

export interface CreateOrderFromAiParams {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  productCode: string;
  productName: string;
  price: number;
  quantity?: number;
  imageUrl?: string;
  paymentMethod?: string;
  note?: string;
  channelId?: string;
  conversationId?: string;
  customerId?: string;
}

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Sinh mã đơn hàng dạng DH-XXXXXX ngẫu nhiên và kiểm tra không trùng
   */
  async generateOrderCode(tenantId: string): Promise<string> {
    for (let attempts = 0; attempts < 10; attempts++) {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const code = `DH-${randomNum}`;
      const existing = await this.prisma.order.findUnique({
        where: { tenantId_orderCode: { tenantId, orderCode: code } },
        select: { id: true },
      });
      if (!existing) {
        return code;
      }
    }
    // Fallback nếu trùng nhiều lần
    return `DH-${Date.now().toString().slice(-6)}`;
  }

  /**
   * Lấy danh sách đơn hàng có phân trang và bộ lọc
   */
  async findAll(tenantId: string, query: OrderQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = { tenantId };

    if (query.status && query.status !== 'all') {
      where.status = query.status;
    }

    if (query.source && query.source !== 'all') {
      where.source = query.source;
    }

    if (query.channelId) {
      where.channelId = query.channelId;
    }

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { orderCode: { contains: term, mode: 'insensitive' } },
        { customerName: { contains: term, mode: 'insensitive' } },
        { customerPhone: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          channel: {
            select: { id: true, name: true, platform: true, avatarUrl: true },
          },
          conversation: {
            select: { id: true, title: true, platform: true },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    return {
      items,
      data: items,
      total,
      page,
      limit,
      totalPages,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Thống kê số lượng đơn hàng và doanh thu của tenant
   */
  async getStats(tenantId: string) {
    const [countsByStatus, totalCount, aiCount, revenueAgg] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { id: true },
      }),
      this.prisma.order.count({ where: { tenantId } }),
      this.prisma.order.count({ where: { tenantId, source: 'AI' } }),
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED' },
        _sum: { finalAmount: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {
      PENDING: 0,
      PROCESSING: 0,
      SHIPPING: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    countsByStatus.forEach((item) => {
      statusCounts[item.status] = item._count.id;
    });

    return {
      total: totalCount,
      pending: statusCounts.PENDING || 0,
      processing: statusCounts.PROCESSING || 0,
      shipping: statusCounts.SHIPPING || 0,
      completed: statusCounts.COMPLETED || 0,
      cancelled: statusCounts.CANCELLED || 0,
      aiOrders: aiCount,
      totalRevenue: revenueAgg._sum.finalAmount || 0,
    };
  }

  /**
   * Xem chi tiết 1 đơn hàng
   */
  async findOne(tenantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: {
        channel: {
          select: { id: true, name: true, platform: true, avatarUrl: true },
        },
        conversation: {
          select: { id: true, title: true, platform: true },
        },
        customer: {
          select: { id: true, name: true, phone: true, avatarUrl: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    return order;
  }

  /**
   * Tạo đơn hàng mới từ nhân viên (Thủ công / Chat)
   */
  async create(tenantId: string, userId: string, dto: CreateOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 1 sản phẩm');
    }

    const orderCode = await this.generateOrderCode(tenantId);

    const totalAmount = dto.items.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
      0,
    );

    const shippingFee = Number(dto.shippingFee) || 0;
    const discountAmount = Number(dto.discountAmount) || 0;
    const finalAmount = Math.max(0, totalAmount + shippingFee - discountAmount);

    const order = await this.prisma.order.create({
      data: {
        tenantId,
        orderCode,
        channelId: dto.channelId || null,
        conversationId: dto.conversationId || null,
        customerId: dto.customerId || null,
        customerName: dto.customerName.trim(),
        customerPhone: dto.customerPhone.trim(),
        customerAddress: dto.customerAddress?.trim() || null,
        items: dto.items as any,
        totalAmount,
        shippingFee,
        discountAmount,
        finalAmount,
        paymentMethod: dto.paymentMethod || 'COD',
        paymentStatus: dto.paymentStatus || 'UNPAID',
        status: dto.status || 'PENDING',
        source: dto.source || 'STAFF',
        note: dto.note?.trim() || null,
        createdById: userId,
      },
      include: {
        channel: {
          select: { id: true, name: true, platform: true },
        },
      },
    });

    this.logger.log(`Order created by staff: ${order.orderCode} (${order.id}) for tenant ${tenantId}`);
    return order;
  }

  /**
   * Tạo đơn hàng tự động từ AI Assistant khi chốt đơn thành công
   */
  async createFromAi(tenantId: string, params: CreateOrderFromAiParams) {
    // Chống tạo trùng: AI có thể gọi create_order lại khi khách nhắn tiếp ("đâu rồi?") mà chưa thấy xác nhận
    if (params.conversationId) {
      const duplicate = await this.prisma.order.findFirst({
        where: {
          tenantId,
          source: 'AI',
          conversationId: params.conversationId,
          customerPhone: params.customerPhone.trim(),
          createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (duplicate) {
        const dupItems = Array.isArray(duplicate.items) ? (duplicate.items as any[]) : [];
        if (dupItems.some((i) => i?.productCode === params.productCode)) {
          this.logger.warn(`AI order duplicate skipped: reuse ${duplicate.orderCode} for conv ${params.conversationId}`);
          return duplicate;
        }
      }
    }

    const orderCode = await this.generateOrderCode(tenantId);
    const qty = Math.max(1, params.quantity || 1);
    const price = Math.max(0, params.price || 0);
    const totalAmount = price * qty;
    const finalAmount = totalAmount;

    const items: OrderItemDto[] = [
      {
        productCode: params.productCode,
        productName: params.productName,
        price,
        quantity: qty,
        imageUrl: params.imageUrl,
      },
    ];

    const order = await this.prisma.order.create({
      data: {
        tenantId,
        orderCode,
        channelId: params.channelId || null,
        conversationId: params.conversationId || null,
        customerId: params.customerId || null,
        customerName: params.customerName.trim(),
        customerPhone: params.customerPhone.trim(),
        customerAddress: params.customerAddress?.trim() || null,
        items: items as any,
        totalAmount,
        shippingFee: 0,
        discountAmount: 0,
        finalAmount,
        paymentMethod: params.paymentMethod || 'COD',
        paymentStatus: 'UNPAID',
        status: 'PENDING', // Đang chờ nhân viên tiếp nhận xử lý
        source: 'AI', // Đơn hàng do AI chốt
        note: params.note?.trim() || 'Đơn hàng do Trợ lý AI tự động chốt qua hội thoại',
      },
    });

    this.logger.log(`Order created automatically by AI: ${order.orderCode} (${order.id}) for tenant ${tenantId}`);
    return order;
  }

  /**
   * Cập nhật trạng thái đơn hàng (Tiếp nhận, Đang giao, Hoàn thành, Hủy...)
   */
  async updateStatus(tenantId: string, id: string, userId: string, dto: UpdateOrderStatusDto) {
    const existing = await this.prisma.order.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.paymentStatus !== undefined && { paymentStatus: dto.paymentStatus }),
        ...(dto.note !== undefined && { note: dto.note }),
        ...(dto.assignedStaffId !== undefined && { assignedStaffId: dto.assignedStaffId }),
        ...(dto.status === 'PROCESSING' && !existing.assignedStaffId && { assignedStaffId: userId }),
      },
      include: {
        channel: {
          select: { id: true, name: true, platform: true },
        },
      },
    });

    this.logger.log(`Order status updated: ${existing.orderCode} -> ${dto.status} by user ${userId}`);
    return updated;
  }

  /**
   * Xóa đơn hàng
   */
  async delete(tenantId: string, id: string) {
    const existing = await this.prisma.order.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    await this.prisma.order.delete({ where: { id } });
    this.logger.log(`Order deleted: ${existing.orderCode} (${id})`);
    return { success: true, message: `Đã xóa đơn hàng ${existing.orderCode}` };
  }
}
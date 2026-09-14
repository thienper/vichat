import { ApiService } from './api.service';

export interface OrderItem {
  id?: string;
  productCode: string;
  productName: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  attributes?: Record<string, any>;
}

export type OrderSource = 'AI' | 'STAFF' | 'WEB';
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

export interface Order {
  id: string;
  tenantId: string;
  orderCode: string;
  source: OrderSource;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  channelId?: string | null;
  conversationId?: string | null;
  customerId?: string | null;
  items: OrderItem[];
  totalAmount: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  note?: string | null;
  staffNote?: string | null;
  createdAt: string;
  updatedAt: string;
  channel?: {
    id: string;
    name: string;
    type: string;
  } | null;
  customer?: {
    id: string;
    name: string;
    phone?: string;
    avatarUrl?: string;
  } | null;
}

export interface OrderStats {
  total: number;
  pending: number;
  processing: number;
  shipping: number;
  completed: number;
  cancelled: number;
  totalRevenue: number;
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus;
  source?: OrderSource;
  channelId?: string;
  startDate?: string;
  endDate?: string;
}

export interface OrderListResponse {
  items: Order[];
  data: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  channelId?: string;
  conversationId?: string;
  customerId?: string;
  items: Array<{
    productCode: string;
    productName: string;
    price: number;
    quantity: number;
    imageUrl?: string;
    attributes?: Record<string, any>;
  }>;
  shippingFee?: number;
  discountAmount?: number;
  paymentMethod?: string;
  note?: string;
  staffNote?: string;
}

export interface UpdateOrderStatusPayload {
  status?: OrderStatus;
  paymentStatus?: string;
  staffNote?: string;
  shippingFee?: number;
  discountAmount?: number;
}

export class OrderService {
  /**
   * Lấy danh sách đơn hàng có phân trang và bộ lọc
   */
  static async getOrders(params?: OrderQueryParams): Promise<OrderListResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.source) query.append('source', params.source);
    if (params?.channelId) query.append('channelId', params.channelId);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return await ApiService.get<OrderListResponse>(`/order${queryString}`);
  }

  /**
   * Lấy thống kê đơn hàng (Tổng đơn, Chờ tiếp nhận, Đang xử lý, Doanh thu...)
   */
  static async getOrderStats(): Promise<OrderStats> {
    return await ApiService.get<OrderStats>('/order/stats');
  }

  /**
   * Lấy chi tiết đơn hàng theo ID
   */
  static async getOrder(id: string): Promise<Order> {
    return await ApiService.get<Order>(`/order/${id}`);
  }

  /**
   * Tạo đơn hàng mới (Dành cho nhân viên chốt đơn thủ công từ inbox hoặc bảng đơn hàng)
   */
  static async createOrder(payload: CreateOrderPayload): Promise<Order> {
    return await ApiService.post<Order>('/order', payload);
  }

  /**
   * Cập nhật trạng thái đơn hàng (Tiếp nhận PENDING -> PROCESSING, hoàn thành, hủy...)
   */
  static async updateOrderStatus(id: string, payload: UpdateOrderStatusPayload): Promise<Order> {
    return await ApiService.patch<Order>(`/order/${id}/status`, payload);
  }

  /**
   * Xóa đơn hàng
   */
  static async deleteOrder(id: string): Promise<{ success: boolean; message: string }> {
    return await ApiService.delete<{ success: boolean; message: string }>(`/order/${id}`);
  }
}

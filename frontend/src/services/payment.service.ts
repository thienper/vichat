import { ApiService } from './api.service';

// ── Response Types ──────────────────────────

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PackageInfo — mirror của `backend/src/modules/payment/payment.service.ts`
 *  → `getPackages()`. Mọi field mà BE trả về đều được khai báo ở đây (một số
 *  optional để tương thích legacy data).
 *
 *  Khi BE thêm field mới vào `Package` model:
 *    1. Thêm cột vào Prisma schema + migration
 *    2. Update `getPackages()` select để expose
 *    3. Update `PackageInfo` ở đây — landing/dashboard sẽ tự có field mới
 * ════════════════════════════════════════════════════════════════════════════
 */
export interface PackageInfo {
  id: number;
  name: string;
  /** URL-friendly identifier. Optional — packages cũ có thể null. */
  slug?: string | null;
  description?: string | null;
  /** Thứ tự hiển thị (nhỏ = trước). Optional. */
  sortOrder?: number;
  /** false = ẩn khỏi landing/checkout. Optional. */
  isActive?: boolean;
  /** 'none' | 'recommended' | 'bestseller' | 'saver'. Optional. */
  badge?: 'none' | 'recommended' | 'bestseller' | 'saver';
  priceMonthly: number;
  /** 0-100. Optional — BE mới thêm field này. */
  discount6mPercent?: number;
  /** 0-100. Optional — BE mới thêm field này. */
  discount12mPercent?: number;
  maxZaloAccounts: number;
  /** Optional — BE mới thêm field này. */
  maxFacebookAccounts?: number;
  /** Optional — BE mới thêm field này. */
  maxTelegramAccounts?: number;
  /** Optional — BE mới thêm field này. */
  maxTiktokAccounts?: number;
  maxStaff: number;
  /** Optional — chỉ có khi package được tạo từ version mới. Landing page dùng fallback. */
  aiMonthlyQuota?: number;
  featureFlags: Record<string, unknown>;
}

export interface CreateOrderResponse {
  orderId: string;
  orderCode: string;
  amount: number;
  qrUrl: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  expiresAt: string;
}

export interface OrderStatusResponse {
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  paidAt: string | null;
}

export interface CurrentSubscription {
  planName: string;
  packageName?: string;
  description: string;
  expiresAt: string;
  daysRemaining: number;
  monthlyPrice: number;
  status: 'free' | 'trial' | 'active' | 'expired';
  packageId: number | null;
  hasUsedTrial: boolean;
}

export interface PaymentInvoice {
  id: string;
  orderCode: string;
  planName: string;
  amount: number;
  months?: number;
  status: string;
  date: string;
  paidAt: string | null;
  expiresAt?: string | null;
  isExpired?: boolean;
  qrUrl?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
}

export interface RefundResponse {
  eligible: boolean;
  message: string;
}

// ── Service ─────────────────────────────────

export class PaymentService {
  /** Danh sách gói (public — không cần auth) */
  static async getPackages(): Promise<PackageInfo[]> {
    return ApiService.get<PackageInfo[]>('/payment/packages');
  }

  /** Tạo đơn thanh toán — trả về QR data */
  static async createOrder(
    packageId: number,
    months: number = 1,
    type: string = 'new',
  ): Promise<CreateOrderResponse> {
    return ApiService.post<CreateOrderResponse>('/payment/create-order', {
      packageId,
      months,
      type,
    });
  }

  /** Lấy chi tiết đơn hàng để tiếp tục thanh toán */
  static async getOrderDetail(orderId: string): Promise<CreateOrderResponse> {
    return ApiService.get<CreateOrderResponse>(`/payment/order/${orderId}`);
  }

  /** Polling trạng thái đơn */
  static async getOrderStatus(orderId: string): Promise<OrderStatusResponse> {
    return ApiService.get<OrderStatusResponse>(`/payment/order-status/${orderId}`);
  }

  /** Thông tin gói hiện tại */
  static async getSubscription(): Promise<CurrentSubscription> {
    return ApiService.get<CurrentSubscription>('/payment/subscription');
  }

  /** Lịch sử hóa đơn */
  static async getInvoices(): Promise<PaymentInvoice[]> {
    return ApiService.get<PaymentInvoice[]>('/payment/invoices');
  }

  /** Hủy đơn pending */
  static async cancelOrder(orderId: string): Promise<void> {
    await ApiService.post(`/payment/cancel-order/${orderId}`, {});
  }

  /** Yêu cầu hoàn tiền */
  static async requestRefund(orderId: string): Promise<RefundResponse> {
    return ApiService.post<RefundResponse>(`/payment/refund/${orderId}`, {});
  }
}

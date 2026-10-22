import { ApiService } from './api.service';

export type PerformancePreset = 'today' | '7d' | 'month' | 'custom';

export interface PerformanceQuery {
  preset: PerformancePreset;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export interface StaffOrderItem {
  id: string;
  orderCode: string;
  amount: number;
  status: string;
  source: string;
  createdAt: string;
  countable: boolean;
}

export interface StaffCustomerItem {
  key: string;
  conversationId: string | null;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerAvatar: string | null;
  platform: string | null;
  firstAssignedAt: string | null;
  lastActivityAt: string | null;
  outboundCount: number;
  hasOrder: boolean;
  orderRevenue: number;
  orders: StaffOrderItem[];
}

export interface StaffPerformanceSummaryItem {
  staffId: string;
  name: string;
  avatarUrl: string | null;
  role: string;
  isActive: boolean;
  caredCustomers: number;
  orderedCustomers: number;
  orders: number;
  cancelledOrders: number;
  revenue: number;
  completedRevenue: number;
  conversionRate: number;
}

export interface StaffPerformanceSummary {
  range: { from: string; to: string };
  totals: {
    caredCustomers: number;
    orderedCustomers: number;
    orders: number;
    revenue: number;
    completedRevenue: number;
  };
  staff: StaffPerformanceSummaryItem[];
}

export interface StaffPerformanceDetail {
  range: { from: string; to: string };
  staff: { staffId: string; name: string; avatarUrl: string | null; role: string };
  summary: StaffPerformanceSummaryItem;
  customers: StaffCustomerItem[];
}

function toQueryString(q: PerformanceQuery): string {
  const params = new URLSearchParams({ preset: q.preset });
  if (q.preset === 'custom') {
    if (q.startDate) params.set('startDate', q.startDate);
    if (q.endDate) params.set('endDate', q.endDate);
  }
  return params.toString();
}

export class StaffPerformanceService {
  /** Tổng hợp hiệu suất & tính công theo từng nhân viên (chỉ chủ doanh nghiệp). */
  static async getSummary(q: PerformanceQuery): Promise<StaffPerformanceSummary> {
    return ApiService.get(`/staff-performance?${toQueryString(q)}`);
  }

  /** Danh sách khách một nhân viên chăm sóc + đơn hàng phát sinh. */
  static async getStaffCustomers(staffId: string, q: PerformanceQuery): Promise<StaffPerformanceDetail> {
    return ApiService.get(`/staff-performance/${encodeURIComponent(staffId)}/customers?${toQueryString(q)}`);
  }
}

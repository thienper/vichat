/**
 * Shape trả về cho GET /admin/billing/stats — 4 KPI ở đầu trang Billing.
 */
export interface BillingStatsDto {
  /** Tổng tiền đã thanh toán thành công trong tháng hiện tại (VND). */
  revenueThisMonth: number;
  /** Số đơn đã thanh toán thành công trong tháng hiện tại. */
  paidOrdersThisMonth: number;
  /** Số đơn đang ở trạng thái pending (cần sale liên hệ). */
  pendingOrders: number;
  /** Gói có doanh thu cao nhất trong 30 ngày gần nhất. null nếu chưa có gì. */
  bestSellerPackage: {
    id: number;
    name: string;
    slug: string | null;
    revenue: number;
  } | null;
}

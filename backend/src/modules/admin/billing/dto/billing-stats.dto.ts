/**
 * Shape trả về cho GET /admin/billing/stats — 4 KPI ở đầu trang Billing.
 */
export interface BillingStatsDto {
  /** Doanh thu trong kỳ đã chọn (VND). */
  revenue: number;
  /** Số đơn đã thanh toán thành công trong kỳ đã chọn. */
  paidOrdersCount: number;
  /** Số đơn đang ở trạng thái pending (cần sale liên hệ). */
  pendingOrdersCount: number;
  /** Tổng số đơn đã phát sinh trong kỳ (bao gồm paid, expired, cancelled). */
  totalOrdersCount: number;
  /** Gói có doanh thu cao nhất trong kỳ. null nếu chưa có gì. */
  bestSellerPackage: {
    id: number;
    name: string;
    slug: string | null;
    revenue: number;
  } | null;
  /** Tên định danh kỳ thống kê (all, 30_days, this_month, etc.) */
  period: string;
  /** Nhãn hiển thị kỳ thống kê (VD: "Toàn thời gian", "Tháng này", "Tháng trước", v.v.) */
  periodLabel: string;

  // ── Backward-compatibility fields cho client cũ ──
  /** Tổng tiền đã thanh toán thành công trong tháng hiện tại (VND). */
  revenueThisMonth: number;
  /** Số đơn đã thanh toán thành công trong tháng hiện tại. */
  paidOrdersThisMonth: number;
  /** Số đơn đang ở trạng thái pending (cần sale liên hệ). */
  pendingOrders: number;
}

import { AdminApiService } from './admin-api.service';

/** ============================================================================
 *  Types — khớp với response trả về từ backend `src/modules/admin/billing/`.
 *  Đặt tại frontend để không phải lặp lại khi đọc; backend là source-of-truth.
 *  ============================================================================ */

export type PackageBadge = 'none' | 'recommended' | 'bestseller' | 'saver';
export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'expired'
  | 'cancelled'
  | 'expired_transfer'
  | 'refund_requested';
export type OrderMethod = 'sepay_vietqr' | 'bank_transfer' | 'momo';

export interface AdminPackage {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  badge: PackageBadge;
  priceMonthly: number;
  discount6mPercent: number;
  discount12mPercent: number;
  maxZaloAccounts: number;
  maxFacebookAccounts: number;
  maxTelegramAccounts: number;
  maxTiktokAccounts: number;
  aiMonthlyQuota: number;
  trialDurationDays?: number;
  maxStaff: number;
  featureFlags: Record<string, unknown>;
  _count?: { tenants: number };
}

export interface AdminOrder {
  id: string;
  orderCode: string;
  amount: number;
  method: string;
  status: OrderStatus;
  type: string;
  months: number;
  tenantId: string;
  tenantName: string;
  tenantSlug: string | null;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  paidAt: string | null;
  expiresAt: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminOrderDetail extends AdminOrder {
  tenant: { id: string; name: string; slug: string; paidUntil: string | null; packageId: number | null } | null;
  user: { id: string; email: string; displayName: string | null; phone: string | null } | null;
  package: { id: number; name: string; slug: string | null; priceMonthly: number } | null;
}

export interface AdminPackageTenant {
  id: string;
  name: string;
  slug: string;
  paidUntil: string | null;
  trialEndsAt: string | null;
  isActive: boolean;
  createdAt: string;
  ownerEmail: string | null;
  ownerName: string | null;
  ownerRole: string | null;
}

export interface BillingStats {
  revenueThisMonth: number;
  paidOrdersThisMonth: number;
  pendingOrders: number;
  bestSellerPackage: {
    id: number;
    name: string;
    slug: string | null;
    revenue: number;
  } | null;

  revenue?: number;
  paidOrdersCount?: number;
  pendingOrdersCount?: number;
  totalOrdersCount?: number;
  period?: string;
  periodLabel?: string;
}

export interface BillingStatsParams {
  period?: string;
  from?: string;
  to?: string;
}

/** ── Registry metadata (mirror của backend feature-registry.ts) ── */

export type QuotaGroup = 'platform' | 'staff' | 'ai' | 'automation' | 'integration';
export type FeatureGroup =
  | 'core'
  | 'messaging'
  | 'productivity'
  | 'team'
  | 'content'
  | 'growth'
  | 'analytics'
  | 'integration';

export interface RegistryQuota {
  key: string;
  label: string;
  description: string;
  group: QuotaGroup;
  groupLabel: string;
  defaultValue: number;
  unlimitedValue: number;
  min: number;
  hint?: string;
  readOnly?: boolean;
}

export interface RegistryFeatureLevel {
  value: string;
  label: string;
  description?: string;
}

export interface RegistryFeature {
  key: string;
  label: string;
  description: string;
  group: FeatureGroup;
  groupLabel: string;
  type: 'boolean' | 'level';
  defaultValue: boolean | string;
  levels?: RegistryFeatureLevel[];
  hint?: string;
  /** True nếu tính năng luôn bật (vd. Hộp thư, Khách hàng) — admin không tắt được. */
  core?: boolean;
  /** Đường dẫn sidebar tương ứng để admin biết feature gate menu nào. */
  menuPath?: string;
}

export interface PackageRegistry {
  quotas: RegistryQuota[];
  features: RegistryFeature[];
  quotaGroups: { key: QuotaGroup; label: string }[];
  featureGroups: { key: FeatureGroup; label: string }[];
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListOrdersParams {
  status?: OrderStatus | '';
  method?: OrderMethod | '';
  orderCode?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  [key: string]: unknown;
}

export interface CreatePackageInput {
  name: string;
  slug: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
  badge?: PackageBadge;
  priceMonthly: number;
  discount6mPercent?: number;
  discount12mPercent?: number;
  maxZaloAccounts: number;
  maxFacebookAccounts?: number;
  maxTelegramAccounts?: number;
  maxTiktokAccounts?: number;
  aiMonthlyQuota?: number;
  trialDurationDays?: number;
  maxStaff: number;
  featureFlags?: Record<string, unknown>;
}

/** ============================================================================
 *  Service — typed wrappers quanh AdminApiService. Không thêm state.
 *  ============================================================================ */

export const AdminBillingService = {
  // ── Stats ──
  getStats: (params?: BillingStatsParams) =>
    AdminApiService.get<BillingStats>('/admin/billing/stats', params as Record<string, unknown>),

  // ── Packages ──
  listPackages: () => AdminApiService.get<AdminPackage[]>('/admin/billing/packages'),

  createPackage: (body: CreatePackageInput) =>
    AdminApiService.post<AdminPackage>('/admin/billing/packages', body),

  updatePackage: (id: number, body: Partial<CreatePackageInput>) =>
    AdminApiService.patch<AdminPackage>(`/admin/billing/packages/${id}`, body),

  /** Soft delete — set isActive=false. Backend từ chối nếu còn tenant dùng. */
  disablePackage: (id: number) =>
    AdminApiService.delete<AdminPackage>(`/admin/billing/packages/${id}`),

  getPackageTenants: (id: number, page = 1, limit = 20) =>
    AdminApiService.get<PagedResponse<AdminPackageTenant>>(
      `/admin/billing/packages/${id}/tenants`,
      { page, limit },
    ),

  /**
   * Metadata của toàn bộ feature flag & quota trong hệ thống. Trả về từ
   * backend registry — admin UI dùng để render form động. Khi dev thêm
   * entry mới vào `feature-registry.ts` phía backend, FE tự động hiển thị
   * field tương ứng mà KHÔNG cần sửa code FE.
   */
  getPackageRegistry: () =>
    AdminApiService.get<PackageRegistry>('/admin/billing/package-registry'),

  // ── Orders ──
  listOrders: (params: ListOrdersParams = {}) =>
    AdminApiService.get<PagedResponse<AdminOrder>>('/admin/billing/orders', params),

  getOrder: (id: string) =>
    AdminApiService.get<AdminOrderDetail>(`/admin/billing/orders/${id}`),

  confirmOrder: (id: string) =>
    AdminApiService.post<AdminOrderDetail>(`/admin/billing/orders/${id}/confirm`),

  cancelOrder: (id: string, reason?: string) =>
    AdminApiService.post<AdminOrder>(`/admin/billing/orders/${id}/cancel`, { reason }),
};

/** Helpers dùng cho UI */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  expired: 'Đã hết hạn',
  cancelled: 'Đã hủy',
  expired_transfer: 'CK sau hết hạn',
  refund_requested: 'Yêu cầu hoàn tiền',
};

export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  expired: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  expired_transfer: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  refund_requested: 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
};

export const PACKAGE_BADGE_LABELS: Record<PackageBadge, { label: string; cls: string }> = {
  none: { label: '', cls: '' },
  recommended: {
    label: 'Khuyên dùng',
    cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  },
  bestseller: {
    label: 'Bán chạy nhất',
    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  saver: {
    label: 'Tiết kiệm',
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
};

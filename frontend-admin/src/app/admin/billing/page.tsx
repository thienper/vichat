'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Banknote,
  Boxes,
  CreditCard,
  Loader2,
  Package as PackageIcon,
  Plus,
  ShoppingCart,
  Star,
} from 'lucide-react';
import {
  AdminBillingService,
  AdminOrder,
  AdminPackage,
  BillingStats,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  OrderStatus,
  PackageRegistry,
} from '@/services/admin-billing.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import { StatCard } from '@/components/common/StatCard';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { PackageCard } from './_components/PackageCard';
import { PackageFormModal } from './_components/PackageFormModal';
import { PackageTenantsModal } from './_components/PackageTenantsModal';
import { OrderDetailModal } from './_components/OrderDetailModal';
import {
  BillingTimeRangeSelector,
  StatsPeriod,
} from './_components/BillingTimeRangeSelector';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';

type Tab = 'packages' | 'orders';
type OrderMethodFilter = '' | 'sepay_vietqr' | 'bank_transfer' | 'momo';

const ORDER_STATUS_OPTIONS: { value: '' | OrderStatus; label: string }[] = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'pending', label: 'Chờ thanh toán' },
  { value: 'paid', label: 'Đã thanh toán' },
  { value: 'expired', label: 'Đã hết hạn' },
  { value: 'cancelled', label: 'Đã hủy' },
  { value: 'expired_transfer', label: 'CK sau hết hạn' },
  { value: 'refund_requested', label: 'Yêu cầu hoàn tiền' },
];

const METHOD_OPTIONS: { value: OrderMethodFilter; label: string }[] = [
  { value: '', label: 'Mọi phương thức' },
  { value: 'sepay_vietqr', label: 'VietQR' },
  { value: 'bank_transfer', label: 'Chuyển khoản NH' },
  { value: 'momo', label: 'MoMo' },
];

export default function AdminBillingPage() {
  const [tab, setTab] = useState<Tab>('packages');

  // ── KPI stats & period filter (refresh on tab change + after mutations) ──
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsKey, setStatsKey] = useState(0);
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('all');
  const [statsFromDate, setStatsFromDate] = useState('');
  const [statsToDate, setStatsToDate] = useState('');

  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);
    AdminBillingService.getStats({
      period: statsPeriod,
      from: statsPeriod === 'custom' && statsFromDate ? statsFromDate : undefined,
      to: statsPeriod === 'custom' && statsToDate ? statsToDate : undefined,
    })
      .then((res) => {
        if (!cancelled) setStats(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Lỗi tải KPI');
        }
      })
      .finally(() => {
        if (!cancelled) setStatsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statsKey, tab, statsPeriod, statsFromDate, statsToDate]);

  // ── Packages (mount-only fetch, refresh sau mutation) ──
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [packagesKey, setPackagesKey] = useState(0);
  const [editingPackage, setEditingPackage] = useState<AdminPackage | null>(null);
  const [showCreatePackage, setShowCreatePackage] = useState(false);
  const [viewingTenants, setViewingTenants] = useState<AdminPackage | null>(null);

  // ── Registry (feature flags + quotas metadata từ backend) ──
  // Cache theo session: dùng chung giữa tất cả các card + modal trong page.
  const [registry, setRegistry] = useState<PackageRegistry | null>(null);

  useEffect(() => {
    let cancelled = false;
    AdminBillingService.getPackageRegistry()
      .then((r) => {
        if (!cancelled) setRegistry(r);
      })
      .catch(() => {
        // Đã có fallback ở PackageCard + PackageFormModal — im lặng ở đây.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await AdminBillingService.listPackages();
        if (!cancelled) setPackages(res || []);
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Lỗi tải gói cước');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [packagesKey]);

  const handleDisablePackage = async (pkg: AdminPackage) => {
    if (!confirm(`Ẩn gói "${pkg.name}"? Shop mới sẽ không thấy gói này nữa.`)) return;
    try {
      await AdminBillingService.disablePackage(pkg.id);
      toast.success(`Đã ẩn gói "${pkg.name}"`);
      setPackagesKey((k) => k + 1);
      setStatsKey((k) => k + 1);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Ẩn gói thất bại');
    }
  };

  // ── Orders ──
  const [statusFilter, setStatusFilter] = useState<'' | OrderStatus>('');
  const [methodFilter, setMethodFilter] = useState<OrderMethodFilter>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const {
    items: orders,
    loading: ordersLoading,
    page: ordersPage,
    totalPages: ordersTotalPages,
    total: ordersTotal,
    setPage: setOrdersPage,
    setSearch: setOrderCodeSearch,
    refresh: refreshOrders,
  } = usePaginatedList<AdminOrder>('/admin/billing/orders', {
    pageSize: 20,
    params: {
      status: statusFilter || undefined,
      method: methodFilter || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
    },
    errorMessage: 'Lỗi tải danh sách đơn hàng',
  });

  // Khi search thay đổi, set về hook (debounce 400ms bên trong)
  useEffect(() => {
    setOrderCodeSearch(orderSearch);
  }, [orderSearch, setOrderCodeSearch]);

  const handleOrderChanged = () => {
    refreshOrders();
    setStatsKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* ── Header ── */}
      <AdminPageHeader
        icon={CreditCard}
        title="Quản Lý Gói Cước & Giao Dịch Thanh Toán"
        subtitle="Thiết lập bảng giá dịch vụ SaaS và quản lý các giao dịch chuyển khoản ngân hàng trên toàn sàn."
        badge={tab === 'packages' ? `${packages.length} gói cước` : `${ordersTotal} đơn hàng`}
        badgeVariant="purple"
      >
        {tab === 'packages' && (
          <button
            onClick={() => setShowCreatePackage(true)}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tạo Gói Mới
          </button>
        )}
      </AdminPageHeader>

      {/* ── Time Range Selector ── */}
      <BillingTimeRangeSelector
        period={statsPeriod}
        onPeriodChange={setStatsPeriod}
        fromDate={statsFromDate}
        toDate={statsToDate}
        onFromDateChange={setStatsFromDate}
        onToDateChange={setStatsToDate}
        loading={statsLoading}
      />

      {/* ── KPI Bar ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={`Doanh thu (${stats?.periodLabel || 'Toàn thời gian'})`}
          icon={Banknote}
          accent="emerald"
          loading={statsLoading}
          value={formatCurrency(stats?.revenue ?? stats?.revenueThisMonth ?? 0)}
          subLabel={`${stats?.paidOrdersCount ?? stats?.paidOrdersThisMonth ?? 0} đơn thành công`}
          footnote={`Đơn chờ: ${stats?.pendingOrdersCount ?? stats?.pendingOrders ?? 0}`}
        />
        <StatCard
          label={`Đơn thành công (${stats?.periodLabel || 'Toàn thời gian'})`}
          icon={ShoppingCart}
          accent="violet"
          loading={statsLoading}
          value={stats?.paidOrdersCount ?? stats?.paidOrdersThisMonth ?? 0}
          footnote={
            stats?.totalOrdersCount !== undefined
              ? `Tổng đơn tạo: ${stats.totalOrdersCount}`
              : 'Đã thanh toán'
          }
        />
        <StatCard
          label="Đơn đang chờ (Pending)"
          icon={Boxes}
          accent="amber"
          loading={statsLoading}
          value={stats?.pendingOrdersCount ?? stats?.pendingOrders ?? 0}
          footnote="Cần sale liên hệ hỗ trợ khách"
        />
        <StatCard
          label={`Gói bán chạy (${stats?.periodLabel || 'Toàn thời gian'})`}
          icon={Star}
          accent="blue"
          loading={statsLoading}
          value={
            stats?.bestSellerPackage
              ? stats.bestSellerPackage.name
              : '—'
          }
          subLabel={
            stats?.bestSellerPackage
              ? formatCurrency(stats.bestSellerPackage.revenue)
              : undefined
          }
          footnote={
            stats?.bestSellerPackage?.slug
              ? `Slug: ${stats.bestSellerPackage.slug}`
              : 'Chưa có giao dịch'
          }
        />
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800">
        <TabButton
          active={tab === 'packages'}
          onClick={() => setTab('packages')}
          icon={PackageIcon}
          label="Gói cước"
          count={packages.length}
        />
        <TabButton
          active={tab === 'orders'}
          onClick={() => setTab('orders')}
          icon={CreditCard}
          label="Đơn hàng"
          count={ordersTotal}
        />
      </div>

      {/* ── Tab content ── */}
      {tab === 'packages' ? (
        <PackagesSection
          packages={packages}
          registry={registry}
          onCreate={() => setShowCreatePackage(true)}
          onEdit={(p) => setEditingPackage(p)}
          onDisable={handleDisablePackage}
          onViewTenants={(p) => setViewingTenants(p)}
        />
      ) : (
        <OrdersSection
          orders={orders}
          loading={ordersLoading}
          page={ordersPage}
          totalPages={ordersTotalPages}
          total={ordersTotal}
          onPageChange={setOrdersPage}
          search={orderSearch}
          onSearchChange={setOrderSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          methodFilter={methodFilter}
          onMethodChange={setMethodFilter}
          fromDate={fromDate}
          onFromChange={setFromDate}
          toDate={toDate}
          onToChange={setToDate}
          onRowClick={(o) => setSelectedOrder(o)}
        />
      )}

      {/* ── Modals ── */}
      {(showCreatePackage || editingPackage !== null) && (
        <PackageFormModal
          editing={editingPackage}
          onClose={() => {
            setShowCreatePackage(false);
            setEditingPackage(null);
          }}
          onSaved={() => {
            setPackagesKey((k) => k + 1);
            setStatsKey((k) => k + 1);
          }}
        />
      )}
      {viewingTenants && (
        <PackageTenantsModal pkg={viewingTenants} onClose={() => setViewingTenants(null)} />
      )}
      {selectedOrder && (
        <OrderDetailModal
          orderId={selectedOrder.id}
          fallback={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onChanged={handleOrderChanged}
        />
      )}
    </div>
  );
}

// ── PackagesSection ─────────────────────────────────────
function PackagesSection({
  packages,
  registry,
  onCreate,
  onEdit,
  onDisable,
  onViewTenants,
}: {
  packages: AdminPackage[];
  registry: PackageRegistry | null;
  onCreate: () => void;
  onEdit: (p: AdminPackage) => void;
  onDisable: (p: AdminPackage) => void;
  onViewTenants: (p: AdminPackage) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Danh sách gói cước ({packages.length})
        </h3>
        <button
          type="button"
          onClick={onCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          Tạo gói mới
        </button>
      </div>
      {packages.length === 0 ? (
        <div className="p-12 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-400">
          Chưa có gói cước nào. Bấm "Tạo gói mới" để bắt đầu.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              registry={registry}
              onEdit={onEdit}
              onDisable={onDisable}
              onViewTenants={onViewTenants}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ── OrdersSection ───────────────────────────────────────
function OrdersSection({
  orders,
  loading,
  page,
  totalPages,
  total,
  onPageChange,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  methodFilter,
  onMethodChange,
  fromDate,
  onFromChange,
  toDate,
  onToChange,
  onRowClick,
}: {
  orders: AdminOrder[];
  loading: boolean;
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (p: number) => void;
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: '' | OrderStatus;
  onStatusChange: (v: '' | OrderStatus) => void;
  methodFilter: OrderMethodFilter;
  onMethodChange: (v: OrderMethodFilter) => void;
  fromDate: string;
  onFromChange: (v: string) => void;
  toDate: string;
  onToChange: (v: string) => void;
  onRowClick: (o: AdminOrder) => void;
}) {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm mã đơn, tên shop, email…"
          className="px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none focus:border-violet-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value as '' | OrderStatus)}
          className={selectCls}
        >
          {ORDER_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={methodFilter}
          onChange={(e) => onMethodChange(e.target.value as OrderMethodFilter)}
          className={selectCls}
        >
          {METHOD_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromChange(e.target.value)}
            className={`${selectCls} flex-1`}
            aria-label="Từ ngày"
          />
          <span className="text-slate-400 text-xs">→</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToChange(e.target.value)}
            className={`${selectCls} flex-1`}
            aria-label="Đến ngày"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
            Đang tải danh sách đơn hàng…
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            Không tìm thấy đơn hàng nào phù hợp
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Mã đơn</th>
                  <th className="py-3.5 px-6">Doanh nghiệp</th>
                  <th className="py-3.5 px-6">Gói / Thời hạn</th>
                  <th className="py-3.5 px-6">Số tiền</th>
                  <th className="py-3.5 px-6">Phương thức</th>
                  <th className="py-3.5 px-6">Trạng thái</th>
                  <th className="py-3.5 px-6">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => onRowClick(o)}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <td className="py-4 px-6 font-mono font-bold text-slate-900 dark:text-white">
                      {o.orderCode}
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                      {o.tenantName}
                      {o.userEmail && (
                        <div className="text-[10px] text-slate-400 font-normal">
                          {o.userEmail}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{o.type === 'new' ? 'Mới' : o.type === 'renew' ? 'Gia hạn' : 'Nâng cấp'}</span>
                      <span className="text-slate-400"> · {o.months ?? 1} tháng</span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                      {formatCurrency(o.amount)}
                    </td>
                    <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                      {o.method === 'sepay_vietqr'
                        ? 'VietQR'
                        : o.method === 'bank_transfer'
                        ? 'CK ngân hàng'
                        : o.method === 'momo'
                        ? 'MoMo'
                        : o.method}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={cn(
                          'text-[10px] font-bold px-2 py-0.5 rounded-full',
                          ORDER_STATUS_BADGE[o.status] ?? 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {ORDER_STATUS_LABELS[o.status] ?? o.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                      {formatDate(o.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && orders.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onChange={onPageChange}
            label="đơn hàng"
          />
        )}
      </div>
    </section>
  );
}

// ── Atoms ────────────────────────────────────────────────
function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof PackageIcon;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
        active
          ? 'border-violet-600 text-violet-600 dark:border-violet-400 dark:text-violet-400'
          : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
      {count !== undefined && (
        <span
          className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-black ${
            active
              ? 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

const selectCls =
  'px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 outline-none focus:border-violet-500';

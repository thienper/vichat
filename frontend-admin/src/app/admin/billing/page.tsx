'use client';

import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Loader2,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import { formatCurrency, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface PricingPackage {
  id: number;
  name: string;
  priceMonthly: number;
  maxZaloAccounts: number;
  maxStaff: number;
  featureFlags: Record<string, unknown>;
  _count: { tenants: number };
}

interface PaymentOrder {
  id: string;
  orderCode: string;
  amount: number;
  status: string;
  type: string;
  tenantId: string;
  tenantName: string;
  paidAt?: string;
  expiresAt: string;
  createdAt: string;
}

export default function AdminBillingPage() {
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  // Packages là dữ liệu tham chiếu gần như không đổi (chỉ có admin chỉnh
  // tay) — tách hẳn ra fetch 1 lần lúc mount, không kéo theo mỗi lần search.
  useEffect(() => {
    let cancelled = false;
    const loadPackages = async () => {
      try {
        const res = await AdminApiService.get<PricingPackage[]>('/admin/billing/packages');
        if (!cancelled) setPackages(res || []);
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Lỗi tải danh sách gói cước');
        }
      }
    };
    loadPackages();
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    items: orders,
    loading,
    page,
    totalPages,
    total,
    setPage,
    search: orderCodeSearch,
    setSearch: setOrderCodeSearch,
    refresh: refreshOrders,
  } = usePaginatedList<PaymentOrder>('/admin/billing/orders', {
    pageSize: 20,
    params: { status: statusFilter || undefined },
    errorMessage: 'Lỗi tải danh sách đơn hàng',
  });

  const handleConfirmOrder = async (order: PaymentOrder) => {
    if (!confirm(`Xác nhận đã nhận thanh toán ${formatCurrency(order.amount)} cho đơn ${order.orderCode}?`)) return;

    try {
      await AdminApiService.post(`/admin/billing/orders/${order.id}/confirm`);
      toast.success(`Đã xác nhận thanh toán đơn ${order.orderCode}`);
      refreshOrders();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Xác nhận đơn thất bại');
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-violet-600" />
          Quản Lý Gói Cước & Giao Dịch Thanh Toán
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Thiết lập bảng giá dịch vụ SaaS và quản lý các giao dịch chuyển khoản ngân hàng trên toàn sàn.
        </p>
      </div>

      {/* ── Pricing Packages Cards ── */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Gói Dịch Vụ SaaS Hiện Hành
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
                    MÃ GÓI #{pkg.id}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {pkg._count.tenants} Doanh nghiệp
                  </span>
                </div>
                <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase">
                  Gói {pkg.name}
                </h4>
                <div className="text-2xl font-black text-violet-600 dark:text-violet-400">
                  {pkg.priceMonthly > 0 ? `${formatCurrency(pkg.priceMonthly)} / tháng` : 'Miễn phí'}
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex justify-between">
                  <span>Số kênh Zalo:</span>
                  <span className="font-bold">{pkg.maxZaloAccounts === -1 ? 'Không giới hạn' : pkg.maxZaloAccounts}</span>
                </div>
                <div className="flex justify-between">
                  <span>Số nhân viên:</span>
                  <span className="font-bold">{pkg.maxStaff === -1 ? 'Không giới hạn' : pkg.maxStaff}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Transactions History ── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Lịch Sử Giao Dịch Chuyển Khoản Toàn Nền Tảng
          </h3>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={orderCodeSearch}
              onChange={(e) => setOrderCodeSearch(e.target.value)}
              placeholder="Tìm mã đơn (VC...)"
              className="px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none focus:border-violet-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 outline-none focus:border-violet-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="paid">Đã thanh toán (Paid)</option>
              <option value="pending">Chờ xác nhận (Pending)</option>
            </select>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
              Đang tải danh sách đơn hàng...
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
                    <th className="py-3.5 px-6">Mã giao dịch</th>
                    <th className="py-3.5 px-6">Doanh nghiệp</th>
                    <th className="py-3.5 px-6">Số tiền</th>
                    <th className="py-3.5 px-6">Thời gian</th>
                    <th className="py-3.5 px-6">Trạng thái</th>
                    <th className="py-3.5 px-6 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-slate-900 dark:text-white">
                        {o.orderCode}
                      </td>

                      <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                        {o.tenantName}
                      </td>

                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                        {formatCurrency(o.amount)}
                      </td>

                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                        {formatDate(o.createdAt)}
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            o.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {o.status === 'paid' ? 'ĐÃ THANH TOÁN' : 'CHỜ CHUYỂN KHOẢN'}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        {o.status === 'pending' && (
                          <button
                            onClick={() => handleConfirmOrder(o)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-sm transition-colors"
                          >
                            Duyệt thanh toán
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          onChange={setPage}
          label="giao dịch"
        />
      </div>
    </div>
  );
}

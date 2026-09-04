'use client';

import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { AdminBillingService, AdminPackage, AdminPackageTenant } from '@/services/admin-billing.service';
import { Pagination } from '@/components/common/Pagination';
import { formatDate } from '@/lib/utils';

interface PackageTenantsModalProps {
  pkg: AdminPackage;
  onClose: () => void;
}

export function PackageTenantsModal({ pkg, onClose }: PackageTenantsModalProps) {
  const [items, setItems] = useState<AdminPackageTenant[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await AdminBillingService.getPackageTenants(pkg.id, page, 20);
        if (!cancelled) {
          setItems(res.items);
          setTotalPages(res.totalPages);
          setTotal(res.total);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [pkg.id, page]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Khách hàng đang dùng: {pkg.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {total} doanh nghiệp đang sử dụng gói này
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
              Đang tải…
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">
              Chưa có doanh nghiệp nào dùng gói này
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-2.5">Doanh nghiệp</th>
                  <th className="py-2.5">Chủ shop</th>
                  <th className="py-2.5">Email</th>
                  <th className="py-2.5">Hết hạn</th>
                  <th className="py-2.5">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((t) => {
                  const expiry = t.paidUntil ?? t.trialEndsAt;
                  const isExpired = expiry ? new Date(expiry) < new Date() : false;
                  return (
                    <tr key={t.id}>
                      <td className="py-3 font-semibold text-slate-900 dark:text-white">
                        {t.name}
                        <div className="text-[10px] text-slate-400 font-mono">{t.slug}</div>
                      </td>
                      <td className="py-3 text-slate-700 dark:text-slate-300">
                        {t.ownerName ?? '—'}
                        {t.ownerRole && (
                          <div className="text-[10px] text-slate-400">{t.ownerRole}</div>
                        )}
                      </td>
                      <td className="py-3 text-slate-500 dark:text-slate-400">
                        {t.ownerEmail ?? '—'}
                      </td>
                      <td className="py-3 text-slate-500 dark:text-slate-400">
                        {expiry ? formatDate(expiry) : '—'}
                      </td>
                      <td className="py-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            !t.isActive
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : isExpired
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {!t.isActive ? 'VÔ HIỆU' : isExpired ? 'ĐÃ HẾT HẠN' : 'CÒN HẠN'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} label="shop" />
      </div>
    </div>
  );
}

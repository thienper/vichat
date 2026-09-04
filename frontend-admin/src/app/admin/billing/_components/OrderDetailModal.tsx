'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Loader2, X, XCircle } from 'lucide-react';
import {
  AdminBillingService,
  AdminOrderDetail,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
} from '@/services/admin-billing.service';
import { formatCurrency, formatDate } from '@/lib/utils';

interface OrderDetailModalProps {
  orderId: string;
  /** Snapshot dùng để hiển thị ngay khi mở (tránh flash "đang tải"). */
  fallback?: { orderCode: string; amount: number; status: string };
  onClose: () => void;
  onChanged: () => void;
}

export function OrderDetailModal({
  orderId,
  fallback,
  onClose,
  onChanged,
}: OrderDetailModalProps) {
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'confirm' | 'cancel' | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    AdminBillingService.getOrder(orderId)
      .then((res) => {
        if (!cancelled) setOrder(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Lỗi tải chi tiết đơn');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const handleConfirm = async () => {
    if (!order) return;
    setBusy('confirm');
    try {
      const updated = await AdminBillingService.confirmOrder(order.id);
      setOrder(updated);
      toast.success(`Đã duyệt thanh toán đơn ${updated.orderCode}`);
      onChanged();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Duyệt thất bại');
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setBusy('cancel');
    try {
      await AdminBillingService.cancelOrder(order.id, cancelReason.trim() || undefined);
      toast.success(`Đã hủy đơn ${order.orderCode}`);
      onChanged();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Hủy đơn thất bại');
    } finally {
      setBusy(null);
    }
  };

  const metadata = (order?.metadata ?? {}) as Record<string, unknown>;
  const bankName = String(metadata.bankName ?? '');
  const accountNumber = String(metadata.accountNumber ?? '');
  const accountName = String(metadata.accountName ?? '');
  const cancelReasonMeta = String(
    (metadata as Record<string, unknown>).cancelReason ?? '',
  );
  const cancelledAtMeta = String((metadata as Record<string, unknown>).cancelledAt ?? '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Chi tiết đơn {order?.orderCode ?? fallback?.orderCode ?? '…'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi và xử lý đơn thanh toán thủ công khi cần thiết.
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

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {loading && !order ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
              Đang tải chi tiết…
            </div>
          ) : order ? (
            <>
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    ORDER_STATUS_BADGE[order.status]
                  }`}
                >
                  {ORDER_STATUS_LABELS[order.status] ?? order.status.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Tạo lúc: {formatDate(order.createdAt)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <Info label="Số tiền" value={formatCurrency(order.amount)} big />
                <Info label="Thời hạn mua" value={`${order.type === 'new' ? 'Mới' : order.type === 'renew' ? 'Gia hạn' : 'Nâng cấp'} · ${order.months ?? 1} tháng`} />
                <Info label="Phương thức" value={order.method} />
                <Info label="Hết hạn đơn" value={formatDate(order.expiresAt)} />
                <Info
                  label="Ngày thanh toán"
                  value={order.paidAt ? formatDate(order.paidAt) : '—'}
                />
                <Info label="Mã giao dịch" value={order.id} mono />
              </div>

              <Section title="Doanh nghiệp">
                <Info label="Tên shop" value={order.tenant?.name ?? '—'} />
                <Info label="Slug" value={order.tenant?.slug ?? '—'} mono />
                <Info
                  label="Gói hiện tại"
                  value={
                    order.tenant?.paidUntil
                      ? `Còn hạn đến ${formatDate(order.tenant.paidUntil)}`
                      : '—'
                  }
                />
              </Section>

              <Section title="Người tạo đơn">
                <Info label="Họ tên" value={order.user?.displayName ?? '—'} />
                <Info label="Email" value={order.user?.email ?? '—'} mono />
                <Info label="SĐT" value={order.user?.phone ?? '—'} />
              </Section>

              <Section title="Gói cước mua">
                <Info label="Tên gói" value={order.package?.name ?? '—'} />
                <Info label="Slug" value={order.package?.slug ?? '—'} mono />
                <Info
                  label="Giá niêm yết"
                  value={
                    order.package?.priceMonthly
                      ? `${formatCurrency(order.package.priceMonthly)} / tháng`
                      : '—'
                  }
                />
              </Section>

              {(bankName || accountNumber || accountName) && (
                <Section title="Thông tin chuyển khoản (QR)">
                  <Info label="Ngân hàng" value={bankName || '—'} />
                  <Info label="Số tài khoản" value={accountNumber || '—'} mono />
                  <Info label="Chủ tài khoản" value={accountName || '—'} />
                </Section>
              )}

              {order.status === 'cancelled' && (cancelReasonMeta || cancelledAtMeta) && (
                <Section title="Lý do hủy">
                  <Info label="Lý do" value={cancelReasonMeta || '—'} />
                  <Info label="Thời điểm" value={cancelledAtMeta ? formatDate(cancelledAtMeta) : '—'} />
                </Section>
              )}

              {order.status === 'pending' && cancelReason.length === 0 && confirmStep === false && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setConfirmStep(true)}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Xác nhận đã nhận tiền
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setCancelReason(' ')}
                    className="px-3 py-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Hủy đơn
                  </button>
                </div>
              )}

              {order.status === 'pending' && confirmStep && (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-4 space-y-3">
                  <p className="text-xs text-emerald-800 dark:text-emerald-200">
                    Xác nhận đã nhận <strong>{formatCurrency(order.amount)}</strong> cho
                    đơn <strong>{order.orderCode}</strong>?
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    Hệ thống sẽ tự động cộng thêm ngày sử dụng cho shop, tạo
                    Subscription row, ghi audit log và gửi email chúc mừng.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={handleConfirm}
                      className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
                    >
                      {busy === 'confirm' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      Xác nhận duyệt
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmStep(false)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              {order.status === 'pending' && cancelReason.length > 0 && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 space-y-3">
                  <p className="text-xs font-bold text-rose-800 dark:text-rose-200">
                    Hủy đơn {order.orderCode}
                  </p>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Lý do hủy (tuỳ chọn, vd. khách tạo nhầm)"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none focus:border-rose-500 min-h-[64px]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={handleCancel}
                      className="flex-1 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
                    >
                      {busy === 'cancel' ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                      Xác nhận hủy
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelReason('')}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        <footer className="flex items-center justify-end px-6 py-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Đóng
          </button>
        </footer>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {title}
      </p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Info({
  label,
  value,
  big,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  big?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={`${big ? 'text-base font-black' : 'font-semibold'} ${mono ? 'font-mono text-[11px]' : ''} text-slate-900 dark:text-white text-right truncate max-w-[60%]`}
      >
        {value}
      </span>
    </div>
  );
}

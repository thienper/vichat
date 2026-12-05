'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  PaymentService,
  CurrentSubscription,
  PaymentInvoice,
  PackageInfo,
  CreateOrderResponse,
} from '@/services/payment.service';
import { ORDER_MONTH_OPTIONS, computeOrderPrice } from '@/lib/billing-price';
import PaymentQrModal from '@/components/payment/PaymentQrModal';
import {
  CreditCard, CheckCircle2, AlertTriangle,
  Check, Shield, Sparkles, Crown, Loader2, RefreshCw,
  QrCode, X, Clock, Calendar, ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

const STATUS_BADGE: Record<string, { className: string; label: string }> = {
  paid: {
    className: 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
    label: 'Đã thanh toán',
  },
  pending: {
    className: 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10',
    label: 'Đang chờ',
  },
  expired: {
    className: 'border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/10',
    label: 'Hết hạn',
  },
  cancelled: {
    className: 'border-zinc-500/30 text-zinc-500 bg-zinc-500/10',
    label: 'Đã hủy',
  },
  refund_requested: {
    className: 'border-purple-500/30 text-purple-600 dark:text-purple-400 bg-purple-500/10',
    label: 'Chờ hoàn tiền',
  },
};

const PLAN_STATUS_BADGE: Record<string, { className: string; label: string }> = {
  active: {
    className: 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-bold',
    label: 'Đang hoạt động',
  },
  trial: {
    className: 'border-sky-500/30 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold',
    label: 'Dùng thử',
  },
  expired: {
    className: 'border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/10 font-bold',
    label: 'Hết hạn',
  },
  free: {
    className: 'border-zinc-500/30 text-zinc-500 bg-zinc-500/10 font-bold',
    label: 'Gói miễn phí',
  },
};

const PLAN_LABELS: Record<string, string> = {
  free: 'Gói Miễn Phí',
  pro: 'Gói PRO Doanh Nghiệp',
  enterprise: 'Gói Enterprise',
};

const DEFAULT_PRO_PACKAGE: PackageInfo = {
  id: 2,
  name: 'pro',
  priceMonthly: 2000,
  maxZaloAccounts: 5,
  maxStaff: -1,
  featureFlags: { ai: true, aiMessagesLimit: 5000, antiban: 'advanced', broadcast: true, crm: true },
};

function PaymentSettingsContent(): React.ReactElement {
  const searchParams = useSearchParams();
  const [subscription, setSubscription] = useState<CurrentSubscription | null>(null);
  const [invoices, setInvoices] = useState<PaymentInvoice[]>([]);
  const [packages, setPackages] = useState<PackageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderLoading, setOrderLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Thời hạn mua (1, 2, 3, 6 hoặc 12 tháng) và gói được chọn
  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);

  // QR Modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [orderData, setOrderData] = useState<CreateOrderResponse | null>(null);

  // ── Load data ──
  const loadData = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const [sub, invs, pkgs] = await Promise.all([
        PaymentService.getSubscription(),
        PaymentService.getInvoices(),
        PaymentService.getPackages(),
      ]);
      setSubscription(sub);
      setInvoices(invs);
      setPackages(pkgs);
    } catch (err) {
      console.error('Failed to load subscription data', err);
      toast.error('Không thể tải thông tin gói dịch vụ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect((): void => {
    loadData();
  }, [loadData]);

  // ── Auto-open upgrade nếu có query param ──
  useEffect((): void => {
    if (searchParams?.get('upgrade') === 'pro' && packages.length > 0 && !orderLoading) {
      const proPkg = packages.find((p) => p.name === 'pro');
      if (proPkg && subscription && subscription.planName !== 'pro') {
        handleCreateOrder(proPkg.id, 1, 'upgrade');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packages, subscription]);

  // ── Đơn pending hiện tại (nếu có) ──
  const activePendingOrder = invoices.find(
    (inv) => inv.status === 'pending' && !inv.isExpired,
  );

  // ── Helper: Toast thông báo màu xanh dương (Info Notice) ──
  const showInfoToast = (message: string, duration: number = 6000) => {
    toast(
      () => (
        <div className="flex items-start gap-3 py-0.5">
          <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-extrabold shadow-xs">
            ℹ
          </div>
          <div className="text-xs text-slate-100 font-medium leading-relaxed">
            {message}
          </div>
        </div>
      ),
      {
        duration,
        style: {
          borderRadius: '16px',
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          boxShadow: '0 10px 30px -5px rgba(14, 165, 233, 0.25)',
          maxWidth: '440px',
        },
      },
    );
  };

  // ── Tạo đơn thanh toán mới ──
  const handleCreateOrder = async (
    packageId: number,
    months: number = 1,
    type: string = 'new',
  ): Promise<void> => {
    // Nếu đang có đơn pending chưa thanh toán -> Chặn và cảnh báo bằng thông báo xanh dương (Info)
    if (activePendingOrder) {
      showInfoToast(
        `Bạn đang có đơn thanh toán ${activePendingOrder.orderCode} (${activePendingOrder.amount.toLocaleString('vi-VN')}đ) chưa hoàn tất. Vui lòng quét mã thanh toán hoặc bấm Hủy đơn cũ trước khi tạo đơn mới!`,
        6000,
      );
      return;
    }

    setOrderLoading(true);
    try {
      const data = await PaymentService.createOrder(packageId, months, type);
      setOrderData(data);
      setQrModalOpen(true);
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể tạo đơn thanh toán';
      // Nếu là thông báo nghiệp vụ (giới hạn ngày, đơn chờ, gia hạn) -> Dùng Info Toast xanh dương
      if (
        message.includes('gia hạn') ||
        message.includes('chưa hoàn tất') ||
        message.includes('đơn thanh toán')
      ) {
        showInfoToast(message, 6000);
      } else {
        toast.error(message);
      }
    } finally {
      setOrderLoading(false);
    }
  };

  // ── Mở lại mã QR của đơn pending có sẵn ──
  const handleResumeOrder = async (inv: PaymentInvoice): Promise<void> => {
    setActionLoadingId(inv.id);
    try {
      const data = await PaymentService.getOrderDetail(inv.id);
      setOrderData(data);
      setQrModalOpen(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể lấy thông tin đơn hàng';
      toast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── Hủy đơn pending ──
  const handleCancelPendingOrder = async (orderId: string): Promise<void> => {
    setActionLoadingId(orderId);
    try {
      await PaymentService.cancelOrder(orderId);
      toast.success('Đã hủy đơn thanh toán thành công');
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể hủy đơn';
      toast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── Sau khi thanh toán thành công ──
  const handlePaymentSuccess = (): void => {
    setQrModalOpen(false);
    setOrderData(null);
    loadData();
  };

  // ── Derived ──
  const planStatusBadge = PLAN_STATUS_BADGE[subscription?.status || 'free'];
  // Các gói trả phí đang bật (landing) — người dùng chọn gói muốn mua
  const paidPackages = packages.filter((p) => p.priceMonthly > 0 && p.isActive !== false);
  const proPkg =
    paidPackages.find(
      (p) => p.slug === 'pro' || p.name?.toLowerCase() === 'pro' || p.name?.toLowerCase().includes('pro'),
    ) ||
    paidPackages[0] ||
    DEFAULT_PRO_PACKAGE;
  const currentPkgId = subscription?.packageId ?? null;
  const selectedPkg =
    paidPackages.find((p) => p.id === selectedPackageId) ||
    paidPackages.find((p) => p.id === currentPkgId) ||
    proPkg;
  const selectedPrice = computeOrderPrice(selectedPkg.priceMonthly, selectedMonths, selectedPkg);
  const selectedPkgLabel = PLAN_LABELS[selectedPkg.slug || ''] || selectedPkg.name;
  const formatVnd = (n: number): string => `${n.toLocaleString('vi-VN')}đ`;

  const isTrial = subscription?.status === 'trial';
  const isActivePro =
    (subscription?.planName?.toLowerCase() === 'pro' ||
      subscription?.planName?.toLowerCase().includes('pro') ||
      subscription?.planName?.toLowerCase().includes('starter') ||
      subscription?.packageName?.toLowerCase().includes('pro')) &&
    subscription?.status === 'active';
  const isExpired = subscription?.status === 'expired';
  const isFree = subscription?.status === 'free' || !subscription?.status;

  const daysRemaining = subscription?.daysRemaining ?? 0;
  // Hạn mới dự kiến = (hạn hiện tại còn hiệu lực, hoặc hôm nay) + số tháng mua
  const projectedExpiry = ((): string => {
    const d = new Date();
    d.setDate(d.getDate() + Math.max(0, daysRemaining));
    d.setMonth(d.getMonth() + selectedMonths);
    return d.toLocaleDateString('vi-VN');
  })();
  // Gia hạn cùng gói đang dùng → 'renew'; còn lại là 'upgrade'
  const orderType = isActivePro && selectedPkg.id === currentPkgId ? 'renew' : 'upgrade';

  const planTitle = isTrial
    ? 'Gói Dùng Thử PRO'
    : isActivePro
      ? (subscription?.packageName || 'Gói PRO Doanh Nghiệp')
      : PLAN_LABELS[subscription?.planName || 'free'] ||
        subscription?.packageName ||
        subscription?.planName ||
        'Gói Miễn Phí';

  const planDesc = isTrial
    ? 'Đang trải nghiệm đầy đủ tính năng PRO miễn phí'
    : isActivePro
      ? (subscription?.description || 'Tối ưu cho đội bán hàng & CSKH đa kênh')
      : isExpired
        ? 'Gói cước đã hết hạn sử dụng — vui lòng mua gói mới'
        : (subscription?.description || 'Trải nghiệm cá nhân');

  if (loading) {
    return (
      <>
        <Topbar title="Gói của tôi" />
        <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Skeleton className="lg:col-span-7 h-64 rounded-3xl" />
            <Skeleton className="lg:col-span-5 h-64 rounded-3xl" />
          </div>
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="Gói của tôi" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">

        {/* ================= KHỐI 1: CẢNH BÁO ĐƠN PENDING (NẾU CÓ) ================= */}
        {activePendingOrder && (
          <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border-2 border-amber-500/30 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
                <Clock className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    Đang có đơn thanh toán chờ xử lý:
                  </h4>
                  <Badge variant="outline" className="font-mono font-extrabold text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/15 text-xs px-2.5">
                    {activePendingOrder.orderCode}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Số tiền:{' '}
                  <strong className="text-foreground font-semibold">
                    {activePendingOrder.amount.toLocaleString('vi-VN')}đ
                  </strong>{' '}
                  ({activePendingOrder.months || 1} tháng) — Vui lòng quét mã hoàn tất hoặc hủy đơn cũ trước khi tạo đơn mới.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <Button
                size="sm"
                onClick={() => handleResumeOrder(activePendingOrder)}
                disabled={actionLoadingId === activePendingOrder.id}
                className="text-xs font-bold gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl shadow-xs px-4 h-9 flex-1 sm:flex-initial justify-center"
              >
                {actionLoadingId === activePendingOrder.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <QrCode className="w-3.5 h-3.5" />
                )}
                Tiếp tục thanh toán
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCancelPendingOrder(activePendingOrder.id)}
                disabled={actionLoadingId === activePendingOrder.id}
                className="text-xs font-semibold text-muted-foreground hover:text-red-500 hover:border-red-500/40 rounded-xl h-9 px-3 shrink-0"
              >
                <X className="w-3.5 h-3.5" /> Hủy đơn
              </Button>
            </div>
          </div>
        )}

        {/* ================= KHỐI 2: TRẠNG THÁI GÓI HIỆN TẠI (dải gọn) ================= */}
        <section className="rounded-2xl border border-border bg-card shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
          <div className="flex items-center gap-3 min-w-0 lg:flex-1">
            <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              {isActivePro ? <Crown className="w-5 h-5 text-amber-500" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-foreground truncate">{planTitle}</h2>
                {planStatusBadge && (
                  <Badge variant="outline" className={`${planStatusBadge.className} text-[11px] px-2.5 py-0.5 rounded-lg`}>
                    {planStatusBadge.label}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{planDesc}</p>
            </div>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-muted/30 text-center lg:min-w-[440px]">
            <div className="px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground flex items-center justify-center gap-1">
                <Calendar className="w-3 h-3" /> {isTrial ? 'Hết dùng thử' : 'Hết hạn'}
              </dt>
              <dd className="text-sm font-bold font-mono text-foreground mt-0.5">{subscription?.expiresAt || '—'}</dd>
            </div>
            <div className="px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Còn lại
              </dt>
              <dd className={`text-sm font-bold font-mono mt-0.5 ${daysRemaining <= 7 ? 'text-red-500' : daysRemaining <= 30 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>
                {daysRemaining > 0 ? `${daysRemaining} ngày` : '0 ngày'}
              </dd>
            </div>
            <div className="px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground flex items-center justify-center gap-1">
                <CreditCard className="w-3 h-3" /> Phí/tháng
              </dt>
              <dd className="text-sm font-bold font-mono text-primary mt-0.5">
                {isTrial ? '0đ' : formatVnd(subscription?.monthlyPrice || (isActivePro ? proPkg.priceMonthly : 0))}
              </dd>
            </div>
          </dl>
        </section>

        {isTrial && (
          <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs flex items-start gap-2.5 text-sky-800 dark:text-sky-200">
            <Sparkles className="w-4 h-4 shrink-0 text-sky-500 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Mua ngay không mất ngày dùng thử</strong> — {daysRemaining} ngày còn lại sẽ được cộng dồn vào gói mới.
            </p>
          </div>
        )}
        {!isTrial && daysRemaining <= 7 && daysRemaining > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs flex items-center gap-2.5 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>Gói sắp hết hạn — gia hạn ngay để không bị gián đoạn kênh kết nối.</span>
          </div>
        )}

        {/* ================= KHỐI 3: MUA / GIA HẠN (các bước + tóm tắt đơn) ================= */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 sm:gap-6 items-start">

          {/* ── Cột trái: các bước chọn ── */}
          <div className="space-y-5 min-w-0">

            {/* Bước 1 */}
            <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              <header className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
                <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center">1</span>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">Chọn gói dịch vụ</h3>
                  <p className="text-[11px] text-muted-foreground">Gói càng cao, giới hạn kênh và AI càng lớn.</p>
                </div>
              </header>
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {paidPackages.map((p) => {
                  const isSel = p.id === selectedPkg.id;
                  const lim = (n: number | undefined): string => (n === -1 ? 'Không giới hạn' : String(n ?? 0));
                  const feats: Array<[string, string]> = [
                    ['Tài khoản Zalo', lim(p.maxZaloAccounts)],
                    ['Tài khoản Facebook', lim(p.maxFacebookAccounts)],
                    ['Tài khoản Telegram', lim(p.maxTelegramAccounts)],
                    ['Tài khoản TikTok', lim(p.maxTiktokAccounts)],
                    ['Tin nhắn AI / tháng', p.aiMonthlyQuota === -1 ? 'Không giới hạn' : (p.aiMonthlyQuota ?? 0).toLocaleString('vi-VN')],
                    ['Nhân viên', lim(p.maxStaff)],
                  ];
                  const badgeLabel =
                    p.badge === 'recommended' ? 'Khuyên dùng'
                      : p.badge === 'bestseller' ? 'Bán chạy'
                        : p.badge === 'saver' ? 'Tiết kiệm' : null;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPackageId(p.id)}
                      aria-pressed={isSel}
                      className={`relative text-left rounded-2xl border-2 p-4 transition-all duration-200 cursor-pointer flex flex-col gap-3 ${isSel
                          ? 'border-primary bg-primary/5 shadow-md'
                          : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-extrabold text-foreground">{PLAN_LABELS[p.slug || ''] || p.name}</span>
                            {p.id === currentPkgId && isActivePro && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">Đang dùng</span>
                            )}
                          </div>
                          {badgeLabel && (
                            <span className="inline-block bg-primary text-primary-foreground text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                              {badgeLabel}
                            </span>
                          )}
                        </div>
                        <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${isSel ? 'bg-primary border-primary text-primary-foreground' : 'border-border'}`}>
                          {isSel && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-foreground tracking-tight">{formatVnd(p.priceMonthly)}</span>
                        <span className="text-xs text-muted-foreground">/ tháng</span>
                      </div>

                      <ul className="space-y-1.5 pt-3 border-t border-border/70">
                        {feats.map(([k, v]) => (
                          <li key={k} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-muted-foreground">{k}</span>
                            <span className={`font-bold ${v === '0' ? 'text-muted-foreground/60' : 'text-foreground'}`}>{v}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Bước 2 */}
            <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              <header className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
                <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center">2</span>
                <div className="flex-1">
                  <h3 className="text-sm font-extrabold text-foreground">Chọn thời hạn</h3>
                  <p className="text-[11px] text-muted-foreground">Mua 6 hoặc 12 tháng để được giảm giá.</p>
                </div>
              </header>
              <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
                {ORDER_MONTH_OPTIONS.map((m) => {
                  const info = computeOrderPrice(selectedPkg.priceMonthly, m, selectedPkg);
                  const isSelected = selectedMonths === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMonths(m)}
                      aria-pressed={isSelected}
                      className={`relative rounded-xl border-2 px-2 pt-5 pb-3 text-center transition-all duration-200 cursor-pointer flex flex-col items-center gap-0.5 ${isSelected
                          ? 'border-primary bg-primary text-primary-foreground shadow-md'
                          : 'border-border bg-card hover:border-primary/40 text-foreground'
                        }`}
                    >
                      {info.discountPercent > 0 && (
                        <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs ${isSelected ? 'bg-amber-400 text-amber-950' : 'bg-emerald-500 text-white'}`}>
                          −{info.discountPercent}%
                        </span>
                      )}
                      <span className="text-base font-extrabold">{m}</span>
                      <span className={`text-[10px] uppercase font-semibold ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>tháng</span>
                      <span className="text-xs font-bold font-mono mt-1.5">{formatVnd(info.amount)}</span>
                      <span className={`text-[10px] font-mono ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                        ≈ {formatVnd(Math.round(info.amount / m))}/th
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* ── Cột phải: tóm tắt đơn hàng (dính khi cuộn) ── */}
          <aside className="xl:sticky xl:top-4 rounded-2xl border-2 border-primary/30 bg-card shadow-md overflow-hidden">
            <header className="px-5 py-4 bg-primary/10 border-b border-primary/20 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" /> Tóm tắt đơn hàng
              </h3>
              <span className="text-[10px] font-bold uppercase text-primary">
                {orderType === 'renew' ? 'Gia hạn' : isExpired ? 'Kích hoạt lại' : 'Mua mới'}
              </span>
            </header>

            <div className="p-5 space-y-4">
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Gói</dt>
                  <dd className="font-bold text-foreground text-right">{selectedPkgLabel}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Thời hạn</dt>
                  <dd className="font-bold text-foreground">{selectedMonths} tháng</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Đơn giá</dt>
                  <dd className="font-mono text-foreground">{formatVnd(selectedPkg.priceMonthly)} × {selectedMonths}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Tạm tính</dt>
                  <dd className="font-mono text-foreground">{formatVnd(selectedPrice.gross)}</dd>
                </div>
                {selectedPrice.discountPercent > 0 && (
                  <div className="flex justify-between gap-3 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <dt>Giảm {selectedPrice.discountPercent}%</dt>
                    <dd className="font-mono">−{formatVnd(selectedPrice.gross - selectedPrice.amount)}</dd>
                  </div>
                )}
              </dl>

              <div className="pt-4 border-t border-dashed border-border flex items-end justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Tổng thanh toán</span>
                <span className="text-2xl font-extrabold text-primary font-mono tracking-tight">{formatVnd(selectedPrice.amount)}</span>
              </div>

              <div className="text-[11px] text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Hạn mới dự kiến:{' '}
                  <strong className="text-foreground font-mono">{projectedExpiry}</strong>
                </span>
              </div>

              <Button
                onClick={() => handleCreateOrder(selectedPkg.id, selectedMonths, orderType)}
                disabled={orderLoading}
                className="w-full h-11 text-sm font-bold gap-2 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:opacity-95 text-white shadow-sm"
              >
                {orderLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                {orderType === 'renew' ? 'Gia hạn & thanh toán' : isExpired ? 'Kích hoạt lại & thanh toán' : 'Thanh toán bằng VietQR'}
              </Button>

              <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" /> Kích hoạt tự động sau khi nhận tiền</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" /> Hoàn tiền 100% trong 7 ngày nếu không hài lòng</li>
                <li className="flex items-center gap-2"><Shield className="w-3.5 h-3.5 text-primary" /> Hỗ trợ kỹ thuật 24/7 qua Hotline &amp; Zalo</li>
              </ul>

              <button
                type="button"
                onClick={loadData}
                className="w-full text-[11px] text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Làm mới dữ liệu
              </button>
            </div>
          </aside>
        </div>

        {/* ================= KHỐI 4: LỊCH SỬ THANH TOÁN & HÓA ĐƠN ================= */}
        <Card className="border border-border/80 bg-card rounded-3xl shadow-xs overflow-hidden">
          <CardHeader className="pb-4 border-b border-border/60 bg-muted/20 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-extrabold flex items-center gap-2 text-foreground">
              <CreditCard className="w-4 h-4 text-primary" /> Lịch sử thanh toán &amp; Hóa đơn
            </CardTitle>
            <Badge variant="outline" className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-lg">
              {invoices.length} giao dịch
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/60 bg-muted/30">
                    <TableHead className="text-xs font-bold uppercase px-5 py-3.5">Mã đơn</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-4 py-3.5">Gói</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-4 py-3.5">Thời hạn</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-4 py-3.5">Số tiền</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-4 py-3.5">Ngày tạo</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-4 py-3.5">Trạng thái</TableHead>
                    <TableHead className="text-xs font-bold uppercase px-5 py-3.5 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length > 0 ? (
                    invoices.map((inv) => {
                      const badge = STATUS_BADGE[inv.status] || STATUS_BADGE.pending;
                      const isPending = inv.status === 'pending';
                      const isExpired = inv.isExpired;

                      return (
                        <TableRow key={inv.id} className="hover:bg-muted/30 text-xs transition-colors">
                          <TableCell className="px-5 py-3.5 font-mono font-extrabold text-primary">
                            {inv.orderCode}
                          </TableCell>
                          <TableCell className="px-4 py-3.5 font-semibold text-foreground">
                            {PLAN_LABELS[inv.planName] || inv.planName}
                          </TableCell>
                          <TableCell className="px-4 py-3.5 font-medium text-foreground">
                            {inv.months || 1} tháng
                          </TableCell>
                          <TableCell className="px-4 py-3.5 font-bold text-foreground font-mono">
                            {inv.amount.toLocaleString('vi-VN')}đ
                          </TableCell>
                          <TableCell className="px-4 py-3.5 text-muted-foreground font-mono">
                            {inv.date}
                          </TableCell>
                          <TableCell className="px-4 py-3.5">
                            <Badge variant="outline" className={`${badge.className} text-[10px] px-2.5 py-0.5 rounded-lg`}>
                              {badge.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-5 py-3.5 text-right">
                            {isPending && !isExpired && (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleResumeOrder(inv)}
                                  disabled={actionLoadingId === inv.id}
                                  className="h-8 px-3 text-xs font-bold gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                                >
                                  {actionLoadingId === inv.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <QrCode className="w-3.5 h-3.5" />
                                  )}
                                  Quét mã
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCancelPendingOrder(inv.id)}
                                  disabled={actionLoadingId === inv.id}
                                  className="h-8 px-2.5 text-xs text-muted-foreground hover:text-red-500 hover:border-red-500/40 rounded-xl"
                                >
                                  <X className="w-3.5 h-3.5" /> Hủy
                                </Button>
                              </div>
                            )}
                            {inv.status === 'paid' && (
                              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-end gap-1">
                                <CheckCircle2 className="w-4 h-4" /> Hoàn tất
                              </span>
                            )}
                            {inv.status === 'cancelled' && (
                              <span className="text-xs text-muted-foreground font-medium">Đã hủy</span>
                            )}
                            {inv.status === 'expired' && (
                              <span className="text-xs text-red-500 font-medium">Hết hạn</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="py-12 text-center text-xs text-muted-foreground">
                        Chưa có lịch sử hóa đơn nào.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* QR Payment Modal */}
      <PaymentQrModal
        isOpen={qrModalOpen}
        onClose={() => { setQrModalOpen(false); setOrderData(null); }}
        onSuccess={handlePaymentSuccess}
        orderData={orderData}
      />
    </>
  );
}

export default function PaymentSettingsPage(): React.ReactElement {
  return (
    <React.Suspense
      fallback={
        <div className="h-screen w-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      }
    >
      <PaymentSettingsContent />
    </React.Suspense>
  );
}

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
import PaymentQrModal from '@/components/payment/PaymentQrModal';
import {
  CreditCard, CheckCircle2, Zap, AlertTriangle,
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

  // Số tháng muốn gia hạn / nâng cấp (1, 2, hoặc 3 tháng)
  const [selectedMonths, setSelectedMonths] = useState<number>(1);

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
        message.includes('ngày') ||
        message.includes('tối đa') ||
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
  const proPkg =
    packages.find(
      (p) =>
        p.slug === 'pro' ||
        p.name?.toLowerCase() === 'pro' ||
        p.name?.toLowerCase().includes('pro'),
    ) || DEFAULT_PRO_PACKAGE;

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
  // Tính số tháng tối đa có thể gia hạn mà không vượt quá trần 90 ngày
  const maxAllowedMonths = Math.max(0, Math.floor((90 - daysRemaining) / 30));
  const isCapReached = daysRemaining >= 90;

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

        {/* ================= KHỐI 2: THÔNG TIN GÓI & QUYỀN LỢI ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">

          {/* Card 1: Gói hiện tại */}
          <Card className="lg:col-span-7 border border-border/80 bg-card rounded-3xl shadow-xs overflow-hidden flex flex-col justify-between">
            <div>
              {/* Card Header */}
              <CardHeader className="pb-4 border-b border-border/60 bg-muted/20 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    {isActivePro ? (
                      <Crown className="w-5 h-5 text-amber-500" />
                    ) : isTrial ? (
                      <Sparkles className="w-5 h-5 text-sky-500" />
                    ) : (
                      <Sparkles className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl font-extrabold text-foreground">
                      {planTitle}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {planDesc}
                    </p>
                  </div>
                </div>
                {planStatusBadge && (
                  <Badge variant="outline" className={`${planStatusBadge.className} text-xs px-3 py-1 rounded-xl`}>
                    {planStatusBadge.label}
                  </Badge>
                )}
              </CardHeader>

              {/* Card Body: Metric Stat Pills */}
              <CardContent className="p-6 space-y-6">

                {/* 3 Metric Stat Boxes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Stat 1: Thời hạn */}
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      {isTrial ? 'Hết hạn dùng thử' : 'Thời hạn gói'}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-foreground font-mono">
                      {subscription?.expiresAt || 'Không thời hạn'}
                    </span>
                  </div>

                  {/* Stat 2: Ngày còn lại */}
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      {isTrial ? 'Dùng thử còn' : 'Còn lại'}
                    </span>
                    <span className={`text-xs sm:text-sm font-bold font-mono ${daysRemaining <= 7 ? 'text-red-500' :
                        daysRemaining <= 30 ? 'text-amber-600 dark:text-amber-400' :
                          'text-foreground'
                      }`}>
                      {daysRemaining > 0 ? `${daysRemaining} ngày` : '0 ngày'}
                    </span>
                  </div>

                  {/* Stat 3: Giá cước */}
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                      {isTrial ? 'Phí dùng thử' : 'Phí hàng tháng'}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-primary font-mono">
                      {isTrial ? '0đ (Miễn phí)' : `${(subscription?.monthlyPrice || (isActivePro ? proPkg.priceMonthly : 0)).toLocaleString('vi-VN')}đ`}
                    </span>
                  </div>
                </div>

                {/* Trial Early Upgrade Notice */}
                {isTrial && (
                  <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs flex items-start gap-2.5 text-sky-800 dark:text-sky-200">
                    <Sparkles className="w-4 h-4 shrink-0 text-sky-500 mt-0.5" />
                    <div className="space-y-0.5 leading-relaxed">
                      <p className="font-bold text-sky-950 dark:text-sky-100">
                        Mua gói ngay hôm nay — Không lo mất ngày dùng thử!
                      </p>
                      <p className="text-[11px] text-sky-800 dark:text-sky-300">
                        Toàn bộ <strong>{daysRemaining} ngày dùng thử còn lại</strong> sẽ được giữ nguyên và cộng dồn trực tiếp vào thời hạn gói mới khi bạn thanh toán.
                      </p>
                    </div>
                  </div>
                )}

                {/* Expiry warning */}
                {!isTrial && daysRemaining <= 7 && daysRemaining > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs flex items-center gap-2.5 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>Gói dịch vụ sắp hết hạn! Gia hạn ngay để không bị gián đoạn tài khoản kênh.</span>
                  </div>
                )}

                {/* Khối chọn thời gian gia hạn / nâng cấp */}
                <div className="p-4 rounded-2xl bg-muted/30 border border-border/70 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-primary" />
                      {isTrial ? 'Chọn thời gian nâng cấp gói PRO:' : isActivePro ? 'Chọn thời gian gia hạn:' : 'Chọn thời gian mua gói PRO:'}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium bg-muted/60 px-2 py-0.5 rounded-lg">
                      Trần tối đa 90 ngày
                    </span>
                  </div>

                  {isCapReached ? (
                    <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-700 dark:text-sky-300">
                      Gói của bạn hiện còn <strong>{daysRemaining} ngày</strong> (đã đạt mức tối đa 90 ngày). Bạn có thể gia hạn tiếp khi thời hạn còn dưới 60 ngày.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5">
                      {[1, 2, 3].map((m) => {
                        const price = proPkg.priceMonthly * m;
                        const isSelected = selectedMonths === m;
                        const isDisabled = m > maxAllowedMonths && maxAllowedMonths > 0;

                        return (
                          <button
                            key={m}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => setSelectedMonths(m)}
                            className={`relative p-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer flex flex-col justify-center items-center gap-1 ${isDisabled
                                ? 'opacity-40 cursor-not-allowed border-border bg-muted/20 text-muted-foreground'
                                : isSelected
                                  ? 'border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary'
                                  : 'border-border/80 bg-card hover:bg-muted/60 text-foreground'
                              }`}
                          >
                            {m === 3 && !isDisabled && (
                              <span className="absolute -top-2.5 bg-primary text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-xs">
                                Tiết kiệm
                              </span>
                            )}
                            <div className="text-xs font-extrabold">{m} tháng</div>
                            <div className={`text-[11px] font-mono ${isDisabled ? 'text-muted-foreground line-through' : isSelected ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
                              {price.toLocaleString('vi-VN')}đ
                            </div>
                            {isDisabled && (
                              <span className="text-[9px] text-amber-600 dark:text-amber-400 font-medium">
                                &gt; 90 ngày
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

              </CardContent>
            </div>

            {/* Card Footer: Action buttons */}
            <div className="p-6 pt-0 flex items-center gap-3 flex-wrap">
              {/* Nút hành động cho tài khoản DÙNG THỬ */}
              {isTrial && (
                <Button
                  onClick={() => handleCreateOrder(proPkg.id, selectedMonths, 'upgrade')}
                  disabled={orderLoading || isCapReached}
                  size="sm"
                  className="text-xs font-bold gap-2 bg-gradient-to-r from-primary via-indigo-600 to-primary hover:opacity-95 text-white rounded-xl h-10 px-5 shadow-sm transition-all active:scale-95"
                >
                  {orderLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                  Nâng cấp PRO ngay ({selectedMonths} tháng — {(proPkg.priceMonthly * selectedMonths).toLocaleString('vi-VN')}đ)
                </Button>
              )}

              {/* Nút hành động cho tài khoản ACTIVE PRO */}
              {isActivePro && (
                <Button
                  onClick={() => handleCreateOrder(proPkg.id, selectedMonths, 'renew')}
                  disabled={orderLoading || isCapReached}
                  size="sm"
                  className={`text-xs font-bold gap-1.5 rounded-xl h-10 px-5 shadow-xs ${isCapReached
                      ? 'bg-muted text-muted-foreground cursor-not-allowed'
                      : 'bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white'
                    }`}
                >
                  {orderLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  {isCapReached
                    ? 'Đã đạt trần 90 ngày'
                    : `Gia hạn ${selectedMonths} tháng (${(proPkg.priceMonthly * selectedMonths).toLocaleString('vi-VN')}đ)`}
                </Button>
              )}

              {/* Nút hành động cho tài khoản GÓI FREE / HẾT HẠN */}
              {!isTrial && !isActivePro && (
                <Button
                  onClick={() => handleCreateOrder(proPkg.id, selectedMonths, 'upgrade')}
                  disabled={orderLoading}
                  size="sm"
                  className="text-xs font-bold gap-1.5 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white rounded-xl h-10 px-5 shadow-xs"
                >
                  {orderLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {isExpired ? 'Kích hoạt lại gói PRO' : 'Nâng cấp PRO'} ({selectedMonths} tháng — {(proPkg.priceMonthly * selectedMonths).toLocaleString('vi-VN')}đ)
                </Button>
              )}

              <Button
                onClick={loadData}
                variant="outline"
                size="sm"
                className="text-xs font-semibold gap-1.5 rounded-xl h-10 px-4"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Làm mới
              </Button>
            </div>
          </Card>

          {/* Card 2: Quyền lợi & Hỗ trợ */}
          <Card className="lg:col-span-5 border border-border/80 bg-card rounded-3xl shadow-xs overflow-hidden flex flex-col justify-between">
            <div>
              <CardHeader className="pb-4 border-b border-border/60 bg-muted/20">
                <CardTitle className="text-sm font-extrabold flex items-center gap-2 text-foreground">
                  <Shield className="w-4 h-4 text-primary" /> Quyền lợi &amp; Hỗ trợ VIP
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3 text-xs leading-relaxed">
                <div className="p-3 rounded-2xl bg-muted/30 border border-border/50 flex items-center gap-2.5 text-foreground font-medium">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <span>Tự động sao lưu dữ liệu hội thoại mỗi ngày</span>
                </div>
                <div className="p-3 rounded-2xl bg-muted/30 border border-border/50 flex items-center gap-2.5 text-foreground font-medium">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <span>Không giới hạn dung lượng tải ảnh &amp; media</span>
                </div>
                <div className="p-3 rounded-2xl bg-muted/30 border border-border/50 flex items-center gap-2.5 text-foreground font-medium">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <span>Hỗ trợ kỹ thuật 24/7 qua Hotline &amp; Zalo</span>
                </div>
                {(isActivePro || isTrial) && (
                  <>
                    <div className="p-3 rounded-2xl bg-primary/5 border border-primary/20 flex items-center gap-2.5 text-foreground font-semibold">
                      <div className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span>5.000 tin nhắn Trợ lý AI Persona / tháng</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-primary/5 border border-primary/20 flex items-center gap-2.5 text-foreground font-semibold">
                      <div className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span>Thuật toán Anti-ban cao cấp 24/7 bảo vệ nick</span>
                    </div>
                  </>
                )}
              </CardContent>
            </div>
            <div className="p-6 pt-0">
              <div className="p-3 rounded-2xl bg-muted/20 border border-dashed border-border text-[11px] text-muted-foreground text-center">
                Chính sách hoàn tiền 100% trong vòng <strong>7 ngày</strong> kể từ ngày thanh toán nếu không hài lòng.
              </div>
            </div>
          </Card>
        </div>

        {/* ================= KHỐI 3: BANNER NÂNG CẤP DÀNH CHO FREE / TRIAL / EXPIRED ================= */}
        {!isActivePro && (
          <Card className="border-2 border-primary/30 bg-gradient-to-r from-primary/15 via-indigo-500/10 to-primary/5 rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] uppercase font-bold tracking-wider">
                      {isTrial ? 'Đang dùng thử' : 'Gói Khuyên Dùng'}
                    </Badge>
                    <h3 className="text-base font-extrabold text-foreground flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500" /> Nâng cấp lên PRO Doanh Nghiệp
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isTrial
                      ? `Không cần đợi hết 14 ngày dùng thử. Mua gói PRO ngay hôm nay để nhận trọn vẹn ${daysRemaining} ngày dùng thử cộng dồn thêm ${selectedMonths} tháng bản quyền!`
                      : `Chỉ ${(proPkg.priceMonthly * selectedMonths).toLocaleString('vi-VN')}đ cho ${selectedMonths} tháng — 5 kênh kết nối, 5.000 tin nhắn AI Persona/tháng, bảo vệ Anti-ban 24/7.`}
                  </p>
                </div>
                <Button
                  onClick={() => handleCreateOrder(proPkg.id, selectedMonths, 'upgrade')}
                  disabled={orderLoading || isCapReached}
                  className="text-xs font-bold gap-2 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white rounded-2xl px-6 h-11 shadow-sm"
                >
                  {orderLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                  Thanh toán ngay ({selectedMonths} tháng — {(proPkg.priceMonthly * selectedMonths).toLocaleString('vi-VN')}đ)
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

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

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PaymentService, CreateOrderResponse, OrderStatusResponse } from '@/services/payment.service';
import {
  Clock, X, CheckCircle2, Copy, AlertTriangle,
  Loader2, CreditCard, Building2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';

interface PaymentQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  orderData: CreateOrderResponse | null;
}

export default function PaymentQrModal({
  isOpen,
  onClose,
  onSuccess,
  orderData,
}: PaymentQrModalProps): React.ReactElement | null {
  const [status, setStatus] = useState<'pending' | 'paid' | 'expired' | 'cancelled'>('pending');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Cleanup intervals ──
  const clearIntervals = useCallback((): void => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  // ── Polling trạng thái ──
  useEffect((): (() => void) => {
    if (!isOpen || !orderData || status !== 'pending') {
      return clearIntervals;
    }

    // Countdown timer
    const expiresAt = new Date(orderData.expiresAt).getTime();
    const updateCountdown = (): void => {
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        setStatus('expired');
        clearIntervals();
      }
    };
    updateCountdown();
    countdownRef.current = setInterval(updateCountdown, 1000);

    // Poll status mỗi 3 giây
    pollingRef.current = setInterval(async (): Promise<void> => {
      try {
        const result: OrderStatusResponse = await PaymentService.getOrderStatus(orderData.orderId);
        if (result.status === 'paid') {
          setStatus('paid');
          clearIntervals();
          toast.success('Thanh toán thành công! 🎉');
          setTimeout((): void => {
            onSuccess();
          }, 2000);
        } else if (result.status === 'expired' || result.status === 'cancelled') {
          setStatus(result.status);
          clearIntervals();
        }
      } catch {
        // Ignore polling errors
      }
    }, 3000);

    return clearIntervals;
  }, [isOpen, orderData, status, clearIntervals, onSuccess]);

  // ── Format time ──
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ── Copy to clipboard ──
  const copyToClipboard = (text: string, label: string): void => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  // ── Handle cancel ──
  const handleCancel = async (): Promise<void> => {
    if (!orderData) return;
    try {
      await PaymentService.cancelOrder(orderData.orderId);
      setStatus('cancelled');
      clearIntervals();
      toast.success('Đã hủy đơn thanh toán');
      onClose();
    } catch {
      toast.error('Không thể hủy đơn');
    }
  };

  if (!isOpen || !orderData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-3xl shadow-2xl w-full max-w-[480px] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Thanh toán qua VietQR</h3>
              <p className="text-[11px] text-muted-foreground">Quét mã QR bằng app ngân hàng</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Status: PAID */}
          {status === 'paid' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500 mx-auto flex items-center justify-center animate-bounce">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">Thanh toán thành công!</h4>
                <p className="text-xs text-muted-foreground mt-1">Gói dịch vụ đã được kích hoạt.</p>
              </div>
            </div>
          )}

          {/* Status: EXPIRED */}
          {status === 'expired' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-10 h-10 text-amber-500" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-amber-600 dark:text-amber-400">Đơn đã hết hạn</h4>
                <p className="text-xs text-muted-foreground mt-1">Vui lòng tạo đơn mới để thanh toán.</p>
              </div>
              <Button onClick={onClose} size="sm" className="rounded-xl text-xs font-bold">
                Đóng
              </Button>
            </div>
          )}

          {/* Status: PENDING */}
          {status === 'pending' && (
            <>
              {/* Timer */}
              <div className="flex items-center justify-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <span className={`text-sm font-mono font-bold ${timeLeft <= 60 ? 'text-red-500 animate-pulse' : 'text-amber-600 dark:text-amber-400'}`}>
                  {formatTime(timeLeft)}
                </span>
                <span className="text-xs text-muted-foreground">còn lại</span>
              </div>

              {/* QR Code */}
              <div className="flex justify-center">
                <div className="bg-white p-3 rounded-2xl border border-border shadow-sm">
                  <img
                    src={orderData.qrUrl}
                    alt="QR thanh toán VietQR"
                    className="w-56 h-56 object-contain"
                    loading="eager"
                  />
                </div>
              </div>

              {/* Thông tin chuyển khoản */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-muted/50 border border-border">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Ngân hàng</span>
                  </div>
                  <span className="font-bold text-foreground">{orderData.bankName}</span>
                </div>

                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-muted/50 border border-border">
                  <span className="text-muted-foreground">Số tài khoản</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-foreground">{orderData.accountNumber}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(orderData.accountNumber, 'STK')}
                      className="text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-muted/50 border border-border">
                  <span className="text-muted-foreground">Chủ tài khoản</span>
                  <span className="font-bold text-foreground">{orderData.accountName}</span>
                </div>

                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-primary/5 border border-primary/20">
                  <span className="text-muted-foreground">Số tiền</span>
                  <span className="font-mono font-extrabold text-primary text-sm">
                    {orderData.amount.toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                  <span className="text-muted-foreground">Nội dung CK</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                      {orderData.orderCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(orderData.orderCode, 'nội dung CK')}
                      className="text-muted-foreground hover:text-emerald-500 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Polling indicator */}
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Đang chờ xác nhận thanh toán...</span>
              </div>

              {/* Warning */}
              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-400">
                ⚠️ Vui lòng nhập <strong>chính xác</strong> nội dung chuyển khoản <strong>{orderData.orderCode}</strong> để hệ thống tự động xác nhận.
              </div>

              {/* Cancel button */}
              <Button
                onClick={handleCancel}
                variant="outline"
                size="sm"
                className="w-full rounded-xl text-xs font-semibold"
              >
                Hủy thanh toán
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

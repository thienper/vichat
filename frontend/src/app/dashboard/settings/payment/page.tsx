'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { PaymentService, CurrentSubscription, PaymentInvoice } from '@/services/payment.service';
import {
  CreditCard, HardDrive, CheckCircle2, XCircle, RefreshCw, Zap,
  Check, X, Shield, Phone, Sparkles, Building2, ChevronRight,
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

export default function PaymentSettingsPage() {
  const [subscription, setSubscription] = useState<CurrentSubscription | null>(null);
  const [invoices, setInvoices] = useState<PaymentInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const sub = await PaymentService.getSubscription();
        const invs = await PaymentService.getInvoices();
        setSubscription(sub);
        setInvoices(invs);
      } catch (err) {
        console.error('Failed to load subscription data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleRenew = () => {
    toast.success('Đang chuyển hướng tới cổng thanh toán gia hạn...');
  };

  return (
    <>
      <Topbar title="Gói của tôi" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Current Plan Card */}
          <Card className="lg:col-span-7 border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold">
                  {subscription?.planName || 'Pro'}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {subscription?.description || 'Tối ưu cho đội bán hàng'}
                </p>
              </div>
              <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-xs">
                Đang hoạt động
              </Badge>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Thời hạn gói:</span>
                  <span className="font-semibold text-foreground">
                    {subscription?.expiresAt || '31/12/2026'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Tài khoản Zalo kết nối:</span>
                  <span className="font-semibold text-foreground">Không giới hạn</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Số nhân viên:</span>
                  <span className="font-semibold text-foreground">Không giới hạn</span>
                </div>
              </div>

              <div className="pt-2">
                <Button onClick={handleRenew} size="sm" className="text-xs font-semibold gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Gia hạn gói
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Features Support Box */}
          <Card className="lg:col-span-5 border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" /> Quyền lợi &amp; Hỗ trợ
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3 text-xs text-muted-foreground leading-relaxed">
              <div className="flex items-center gap-2 text-foreground">
                <Check className="w-4 h-4 text-emerald-500" /> Tự động sao lưu dữ liệu mỗi ngày
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <Check className="w-4 h-4 text-emerald-500" /> Không giới hạn dung lượng tải ảnh/media
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <Check className="w-4 h-4 text-emerald-500" /> Hỗ trợ kỹ thuật 24/7 qua Hotline / Zalo
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Invoice History Table */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary" /> Lịch sử thanh toán &amp; Hóa đơn
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/40">
                    <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">Mã HĐ</TableHead>
                    <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">Gói</TableHead>
                    <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">Số tiền</TableHead>
                    <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">Ngày</TableHead>
                    <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length > 0 ? (
                    invoices.map((inv) => (
                      <TableRow key={inv.id} className="hover:bg-muted/40 text-xs">
                        <TableCell className="px-4 py-3 font-mono font-bold text-primary">{inv.id}</TableCell>
                        <TableCell className="px-4 py-3 font-medium text-foreground">{inv.planName}</TableCell>
                        <TableCell className="px-4 py-3 font-semibold text-foreground">
                          {inv.amount.toLocaleString('vi-VN')}đ
                        </TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground font-mono">{inv.date}</TableCell>
                        <TableCell className="px-4 py-3 text-right pr-6">
                          <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px]">
                            {inv.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                        Chưa có lịch sử hóa đơn.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

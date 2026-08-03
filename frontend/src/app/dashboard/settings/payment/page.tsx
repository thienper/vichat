'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { PaymentService, CurrentSubscription, PaymentInvoice } from '@/services/payment.service';
import {
  CreditCard, HardDrive, CheckCircle2, XCircle, RefreshCw, Zap,
  Check, X, Shield, Phone, Sparkles, Building2, ChevronRight,
} from 'lucide-react';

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
    alert('Đang mở cổng thanh toán gia hạn gói Pro...');
  };

  return (
    <>
      <Topbar title="Gói của tôi" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* Top Grid: Current Plan Box + Payment History Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Current Plan Card (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-slate-800">
                  {subscription?.planName || 'Pro'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {subscription?.description || 'Tối ưu cho đội bán hàng'}
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-emerald-500 text-white font-extrabold text-xs shadow-2xs">
                Đang hoạt động
              </span>
            </div>

            <div className="space-y-1 pt-1 text-xs">
              <div className="font-semibold text-slate-600">
                Hết hạn:{' '}
                <strong className="text-slate-800">
                  {subscription?.expiresAt} (còn {subscription?.daysRemaining} ngày)
                </strong>
              </div>
              <div className="font-semibold text-slate-600">
                Giá:{' '}
                <strong className="text-slate-800">
                  {subscription?.monthlyPrice.toLocaleString('vi-VN')}đ/tháng
                </strong>
              </div>
            </div>

            {/* Storage Progress Bar */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-slate-500" /> Dung lượng lưu trữ
                </span>
                <span className="font-mono text-slate-600">
                  {subscription?.usedStorageMb} MB / 20 GB
                </span>
              </div>

              {/* Progress Bar Container */}
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      1,
                      ((subscription?.usedStorageMb || 0) / (subscription?.totalStorageMb || 20480)) * 100,
                    )}%`,
                  }}
                />
              </div>

              <div className="space-y-1 text-[11px] text-slate-500 font-medium pt-1">
                <div className="flex justify-between">
                  <span>🖼️ Ảnh/File hội thoại</span>
                  <span className="font-mono font-bold">{subscription?.chatStorageMb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span>🖼️ Ảnh sản phẩm</span>
                  <span className="font-mono font-bold">{subscription?.productStorageMb} MB</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleRenew}
              className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Gia hạn ngay
            </button>
          </div>

          {/* Payment History Table (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
              <CreditCard className="w-4 h-4 text-primary-500" />
              <span>Lịch sử thanh toán</span>
            </h4>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[320px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">MÃ ĐƠN</th>
                    <th className="py-2.5 px-3">GÓI</th>
                    <th className="py-2.5 px-3">SỐ TIỀN</th>
                    <th className="py-2.5 px-3">TRẠNG THÁI</th>
                    <th className="py-2.5 px-3 text-right">NGÀY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-pink-600 truncate max-w-[100px]">
                        {inv.code}
                      </td>
                      <td className="py-3 px-3 lowercase font-semibold text-slate-700">{inv.planName}</td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {inv.amount.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 font-bold text-[10px] lowercase">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500 text-[11px]">
                        {inv.date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Bottom Section: ⚡ Nâng cấp / Đổi gói */}
        <div className="space-y-4 pt-2">
          <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" /> Nâng cấp / Đổi gói
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Plan 1: Dùng thử */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Dùng thử</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">0đ</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 14 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>200 MB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 1 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 1 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hộp thư đa kênh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> AI tư vấn cơ bản
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Tạo đơn từ chat
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Gửi hàng loạt
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Scan tài liệu gửi khách
                  </li>
                </ul>
              </div>

              <button disabled className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold cursor-not-allowed">
                Gói thấp hơn
              </button>
            </div>

            {/* Plan 2: Starter */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Starter</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">1.200.000đ</span>
                    <span className="text-xs text-slate-400 font-semibold">/tháng</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 7 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>10 GB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 10 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 30 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hộp thư đa kênh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Scan tài liệu gửi khách (PDF)
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Đăng Facebook + Watermark
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Báo cáo hiệu suất
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Chúc mừng sinh nhật KH
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Gửi hàng loạt + Lịch
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Watermark + Catalog sản phẩm
                  </li>
                </ul>
              </div>

              <button disabled className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold cursor-not-allowed">
                Gói thấp hơn
              </button>
            </div>

            {/* Plan 3: Pro (CURRENT PLAN — Highlighted) */}
            <div className="bg-blue-50/40 border-2 border-primary-500 rounded-2xl p-5 shadow-md flex flex-col justify-between space-y-4 relative">
              {/* Badge Top */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary-600 text-white font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                GÓI HIỆN TẠI
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <h4 className="font-extrabold text-sm text-primary-700">Pro</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">2.600.000đ</span>
                    <span className="text-xs text-slate-400 font-semibold">/tháng</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 7 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-700 font-medium pt-2 border-t border-blue-200/60">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-primary-500 shrink-0" /> Dung lượng: <strong>20 GB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 20 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 50 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Tất cả tính năng Starter
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> AI tư vấn + tạo đơn
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Scan tài liệu gửi khách (PDF)
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Đăng Facebook · Google Business · YouTube
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Zalo OA chính thống + ZNS
                  </li>
                </ul>
              </div>

              <button
                onClick={handleRenew}
                className="w-full py-2.5 rounded-xl border border-primary-500 bg-white hover:bg-primary-50 text-primary-600 text-xs font-bold transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Gia hạn
              </button>
            </div>

            {/* Plan 4: Enterprise */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Enterprise</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">Liên hệ</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Quy mô lớn, đa chi nhánh</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>Không giới hạn</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Không giới hạn tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Không giới hạn nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Tất cả tính năng Pro
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Zalo OA chính thống + ZNS
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Multi-tenant / nhiều chi nhánh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hỗ trợ ưu tiên 1-1
                  </li>
                </ul>
              </div>

              <button
                onClick={() => alert('Đã gửi yêu cầu tư vấn gói Enterprise cho chuyên viên!')}
                className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Liên hệ tư vấn
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

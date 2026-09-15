'use client';

import React from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  ScanLine, FileText, Receipt, CreditCard, Sparkles, CheckCircle2,
  ArrowRight, ShieldCheck, Cpu, UploadCloud, Clock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ScanPage() {
  return (
    <>
      <Topbar title="Scan tài liệu &amp; OCR" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Hero Banner */}
        <div className="p-4 sm:p-6 rounded-2xl border border-border bg-linear-to-r from-primary/10 via-primary/5 to-transparent flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary text-xs font-semibold">
                <Sparkles className="w-3 h-3 mr-1" /> Sắp ra mắt (Beta 2.0)
              </Badge>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-foreground">
              Công nghệ AI Trích xuất Dữ liệu Thông minh từ Hình ảnh &amp; Tài liệu
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
              Tự động đọc và trích xuất thông tin từ hóa đơn chuyển khoản ngân hàng, chứng từ thanh toán, danh sách đơn hàng viết tay của khách trong cuộc hội thoại để tạo đơn tức thì.
            </p>
          </div>

          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0 shadow-inner">
            <ScanLine className="w-6 h-6 sm:w-8 sm:h-8 stroke-[1.75]" />
          </div>
        </div>

        {/* Feature Cards Grid (3 Columns) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          
          <Card className="border-border bg-card shadow-xs hover:border-primary/40 transition-colors">
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2">
                <Receipt className="w-5 h-5" />
              </div>
              <CardTitle className="text-sm font-semibold text-foreground">
                OCR Bill Chuyển Khoản Ngân Hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Tự động nhận diện ảnh chụp bill chuyển khoản từ mọi ngân hàng (Vietcombank, MB, Techcombank, ACB, MoMo...), đọc chính xác số tiền, mã giao dịch và đối soát đơn hàng.
              </p>
              <div className="pt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Nhận diện số tiền</span>
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Đối soát tự động</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs hover:border-primary/40 transition-colors">
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2">
                <FileText className="w-5 h-5" />
              </div>
              <CardTitle className="text-sm font-semibold text-foreground">
                Trích xuất Danh sách Đơn Viết Tay
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Khách gửi danh sách mặt hàng viết tay hoặc bảng kê sản phẩm? AI tự động nhận dạng chữ viết tiếng Việt, phân loại số lượng và tạo giỏ hàng nháp cho nhân viên chốt đơn.
              </p>
              <div className="pt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Đọc chữ viết tay</span>
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Khớp tên sản phẩm</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs hover:border-primary/40 transition-colors">
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2">
                <CreditCard className="w-5 h-5" />
              </div>
              <CardTitle className="text-sm font-semibold text-foreground">
                Quét Thông tin Khách hàng &amp; CCCD
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Dành cho các ngành dịch vụ, bảo hiểm, bất động sản cần thu thập thông tin định danh: đọc tên, số CMND/CCCD, địa chỉ thường trú và tự động cập nhật vào CRM.
              </p>
              <div className="pt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Bảo mật chuẩn eKYC</span>
                <span className="px-2 py-0.5 rounded bg-muted font-medium">Tự điền CRM</span>
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Workflow Showcase Card */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Cpu className="w-4 h-4 text-primary" />
              <span>Quy trình Xử lý Tự động tích hợp trong ViChat Inbox</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              
              <div className="p-4 rounded-xl border border-border bg-muted/30 text-center space-y-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center mx-auto text-xs font-bold">
                  1
                </div>
                <p className="text-xs font-semibold text-foreground">Khách gửi ảnh vào Chat</p>
                <p className="text-[11px] text-muted-foreground">Ảnh chụp bill, hóa đơn qua Zalo hoặc Facebook.</p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 text-center space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center mx-auto text-xs font-bold">
                  2
                </div>
                <p className="text-xs font-semibold text-foreground">AI OCR Xử lý</p>
                <p className="text-[11px] text-muted-foreground">Bóc tách dữ liệu theo thời gian thực dưới 2 giây.</p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 text-center space-y-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto text-xs font-bold">
                  3
                </div>
                <p className="text-xs font-semibold text-foreground">Gợi ý tạo đơn</p>
                <p className="text-[11px] text-muted-foreground">Hiển thị thẻ xác nhận ngay bên cạnh khung chat.</p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 text-center space-y-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto text-xs font-bold">
                  4
                </div>
                <p className="text-xs font-semibold text-foreground">Đồng bộ ERP</p>
                <p className="text-[11px] text-muted-foreground">Đẩy đơn sang KiotViet / Nhanh.vn chỉ với 1 click.</p>
              </div>

            </div>
          </CardContent>
        </Card>

      </div>
    </>
  );
}

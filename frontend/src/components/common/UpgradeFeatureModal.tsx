'use client';

import React from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, CheckCircle2, Lock, ArrowRight, Zap, X } from 'lucide-react';
import { RegistryFeatureFE } from '@/services/package-features.service';

interface UpgradeFeatureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: RegistryFeatureFE | null;
  currentPackageName?: string;
}

export function UpgradeFeatureModal({
  open,
  onOpenChange,
  feature,
  currentPackageName = 'Dùng thử',
}: UpgradeFeatureModalProps) {
  const featureTitle = feature?.label || 'Tính năng Nâng cao';
  const featureDesc =
    feature?.description ||
    'Tính năng này thuộc các gói trả phí. Nâng cấp ngay để tối ưu hóa quy trình bán hàng và tự động hóa CSKH.';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-md p-0 overflow-hidden border border-border/80 bg-card text-card-foreground shadow-2xl rounded-3xl transition-colors duration-200"
      >
        {/* Decorative Top Glow — Brand Indigo/Violet Ambient */}
        <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-primary/15 via-primary/5 to-transparent pointer-events-none" />

        <div className="p-6 relative z-10 space-y-5">
          {/* Top Bar: Icon, Badge & Explicit Close 'X' Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shadow-xs shrink-0">
                <Lock className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <Badge className="bg-primary/10 text-primary border border-primary/25 px-2.5 py-1 font-bold text-[11px] tracking-wide rounded-full flex items-center gap-1.5 shadow-none">
                <Sparkles className="w-3 h-3 text-primary" />
                GÓI TRẢ PHÍ (PRO)
              </Badge>
            </div>

            {/* Custom Close Button: Guarantees reliable closing and high contrast */}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Đóng"
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Title & Description */}
          <DialogHeader className="text-left space-y-2">
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-1.5 flex-wrap">
              Mở khóa <span className="text-primary font-extrabold">{featureTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {featureDesc}
            </DialogDescription>
          </DialogHeader>

          {/* Value Proposition Checklist */}
          <div className="bg-muted/40 border border-border/70 rounded-2xl p-4 space-y-2.5">
            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-primary" /> Quyền lợi khi nâng cấp:
            </div>
            <ul className="text-xs text-foreground space-y-2.5">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Toàn quyền sử dụng tính năng <strong className="text-foreground">{featureTitle}</strong> không giới hạn</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Tăng hạn mức kết nối kênh, nhân viên & quota AI hàng tháng</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Hỗ trợ kỹ thuật ưu tiên 24/7 &amp; công nghệ chống khóa tài khoản đa kênh</span>
              </li>
            </ul>
          </div>

          {/* Package Status Banner */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-primary/5 border border-primary/15 rounded-2xl text-xs">
            <span className="text-muted-foreground">Gói hiện tại của bạn:</span>
            <span className="font-bold text-primary uppercase tracking-wide">
              {currentPackageName}
            </span>
          </div>

          {/* Actions CTA */}
          <div className="flex flex-col gap-2 pt-1">
            <Button
              asChild
              className="w-full bg-gradient-to-r from-primary via-indigo-600 to-primary hover:opacity-95 text-white font-bold h-11 rounded-xl shadow-md shadow-primary/25 text-xs sm:text-sm transition-all duration-200 active:scale-[0.99]"
            >
              <Link
                href="/dashboard/settings/payment"
                onClick={() => onOpenChange(false)}
                className="flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Nâng cấp gói cước ngay
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              className="w-full text-muted-foreground hover:text-foreground hover:bg-muted/60 text-xs font-medium rounded-xl h-9"
            >
              <Link
                href="/dashboard/settings/payment"
                onClick={() => onOpenChange(false)}
              >
                Xem chi tiết các gói &amp; bảng giá
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

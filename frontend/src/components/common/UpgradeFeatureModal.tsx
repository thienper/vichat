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
import { Sparkles, CheckCircle2, Lock, ArrowRight, Zap } from 'lucide-react';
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
  currentPackageName = 'Free',
}: UpgradeFeatureModalProps) {
  const featureTitle = feature?.label || 'Tính năng Nâng cao';
  const featureDesc =
    feature?.description ||
    'Tính năng này thuộc các gói trả phí. Nâng cấp ngay để tối ưu hóa quy trình bán hàng và tự động hóa CSKH.';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden border border-violet-500/30 bg-slate-950 text-slate-100 shadow-2xl rounded-2xl">
        {/* Decorative Top Glow — purple gradient */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-violet-500/20 via-purple-500/10 to-transparent pointer-events-none" />

        <div className="p-6 relative z-10 space-y-5">
          {/* Header Icon & Badge */}
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/30 border border-violet-500/40 text-violet-400 flex items-center justify-center shadow-lg shadow-violet-500/10">
              <Lock className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <Badge className="bg-gradient-to-r from-violet-500/20 to-purple-500/20 text-violet-300 border border-violet-500/40 px-3 py-1 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              GÓI TRẢ PHÍ (PRO / ENTERPRISE)
            </Badge>
          </div>

          {/* Title & Description */}
          <DialogHeader className="text-left space-y-2">
            <DialogTitle className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Mở khóa <span className="text-violet-400">{featureTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-300 leading-relaxed">
              {featureDesc}
            </DialogDescription>
          </DialogHeader>

          {/* Value Proposition Checklist */}
          <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-violet-400" /> Quyền lợi khi nâng cấp:
            </div>
            <ul className="text-xs text-slate-200 space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Toàn quyền sử dụng tính năng <strong>{featureTitle}</strong> không giới hạn</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Tăng hạn mức kết nối kênh, nhân viên & quota AI hàng tháng</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Hỗ trợ kỹ thuật ưu tiên 24/7 & chống khóa tài khoản đa kênh</span>
              </li>
            </ul>
          </div>

          {/* Package Status Banner */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl text-xs">
            <span className="text-slate-400">Gói hiện tại của bạn:</span>
            <span className="font-bold text-violet-300 uppercase tracking-wide">
              {currentPackageName}
            </span>
          </div>

          {/* Actions CTA */}
          <div className="flex flex-col gap-2.5 pt-2">
            <Button
              asChild
              className="w-full bg-gradient-to-r from-violet-500 via-purple-600 to-violet-700 hover:from-violet-600 hover:to-purple-700 text-white font-bold py-5 rounded-xl shadow-lg shadow-violet-500/25 border border-violet-400/40 text-sm transition-all duration-200 hover:scale-[1.01]"
            >
              <Link
                href="/dashboard/settings/payment"
                onClick={() => onOpenChange(false)}
                className="flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Nâng cấp gói cước ngay
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              className="w-full text-slate-400 hover:text-slate-200 hover:bg-slate-900 text-xs font-medium"
            >
              <Link
                href="/dashboard/settings/payment"
                onClick={() => onOpenChange(false)}
              >
                Xem chi tiết các gói & bảng giá
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


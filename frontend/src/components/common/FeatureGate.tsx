'use client';

import React, { ReactNode } from 'react';
import Link from 'next/link';
import { usePackageFeatures } from '@/components/providers/PackageFeaturesProvider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Lock, ArrowRight, CheckCircle2, Zap, ShieldCheck, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeatureGateProps {
  /** Key định danh feature trong feature registry (vd: 'broadcast', 'reminders', 'antiban', 'ai') */
  featureKey: string;
  /** Nội dung cần hiển thị nếu có quyền (tùy chọn khi mode='card') */
  children?: ReactNode;
  /** Tiêu đề hiển thị trên thẻ khóa (mặc định lấy từ feature registry) */
  customTitle?: string;
  /** Mô tả chi tiết (mặc định lấy từ feature registry) */
  customDescription?: string;
  /** Danh sách quyền lợi/lợi ích nổi bật */
  benefits?: string[];
  /** Chế độ hiển thị:
   *  - 'blur': Che mờ nội dung phía sau + hiện thẻ nâng cấp ở giữa (khuyên dùng cho trang chi tiết)
   *  - 'card': Chỉ hiển thị thẻ nâng cấp mà không render nội dung con
   *  - 'hidden': Ẩn hoàn toàn nếu không có quyền
   */
  mode?: 'blur' | 'card' | 'hidden';
  /** ClassName bổ sung cho wrapper ngoài */
  className?: string;
}

export function FeatureGate({
  featureKey,
  children,
  customTitle,
  customDescription,
  benefits,
  mode = 'blur',
  className,
}: FeatureGateProps) {
  const { isEnabled, getFeature, data, loading } = usePackageFeatures();

  // Khi đang tải dữ liệu ban đầu
  if (loading) {
    if (mode === 'card') {
      return (
        <div className={cn('p-12 flex flex-col items-center justify-center gap-3 text-slate-400', className)}>
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          <span className="text-xs font-semibold text-slate-400">Đang kiểm tra quyền tính năng...</span>
        </div>
      );
    }
    return <div className={cn('opacity-40 pointer-events-none', className)}>{children}</div>;
  }

  const enabled = isEnabled(featureKey);

  // Nếu feature đã được bật trong gói cước -> Render bình thường 100%
  if (enabled) {
    return <>{children}</>;
  }

  // Nếu chế độ hidden -> ẩn hẳn
  if (mode === 'hidden') {
    return null;
  }

  const featureDef = getFeature(featureKey);
  const title = customTitle || featureDef?.label || 'Tính năng Nâng cao';
  const description =
    customDescription ||
    featureDef?.description ||
    'Tính năng này chỉ có trên các gói trả phí. Nâng cấp ngay để mở khóa toàn bộ sức mạnh và tự động hóa quy trình.';

  const defaultBenefits = [
    `Toàn quyền sử dụng tính năng ${title} không giới hạn`,
    'Tăng tốc độ chăm sóc khách hàng và nâng cao tỷ lệ chốt đơn',
    'Bảo vệ tài khoản đa kênh & hỗ trợ kỹ thuật ưu tiên 24/7',
  ];

  const displayBenefits = benefits && benefits.length > 0 ? benefits : defaultBenefits;
  const currentPackageName = data?.package?.name || 'Free';

  const LockCard = (
    <div className="relative max-w-lg w-full mx-auto p-6 sm:p-8 rounded-3xl bg-slate-900/95 border border-amber-500/30 backdrop-blur-2xl shadow-2xl shadow-amber-500/10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
      {/* Background radial glow */}
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Header Badge & Lock Icon */}
      <div className="flex flex-col items-center gap-3 relative z-10">
        <Badge className="bg-gradient-to-r from-amber-500/15 via-orange-500/20 to-amber-500/15 text-amber-300 border border-amber-500/30 px-3.5 py-1 text-xs font-bold tracking-wide uppercase flex items-center gap-1.5 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          Tính năng Gói Trả Phí (Pro / Enterprise)
        </Badge>

        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/25 to-orange-500/30 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-xl shadow-amber-500/20 mt-1">
          <Lock className="w-8 h-8" strokeWidth={2.2} />
        </div>
      </div>

      {/* Title & Description */}
      <div className="space-y-2 relative z-10">
        <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
          Mở khóa <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300 bg-clip-text text-transparent">{title}</span>
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
          {description}
        </p>
      </div>

      {/* Benefits List */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 text-left space-y-2.5 relative z-10">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400" /> Quyền lợi vượt trội:
        </div>
        <ul className="space-y-2 text-xs text-slate-200">
          {displayBenefits.map((benefit, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Current Package Indicator */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs relative z-10">
        <span className="text-slate-400">Gói hiện tại của bạn:</span>
        <span className="font-bold text-amber-300 uppercase tracking-wider">
          {currentPackageName}
        </span>
      </div>

      {/* CTA Buttons */}
      <div className="space-y-2.5 pt-1 relative z-10">
        <Button
          asChild
          className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-extrabold py-5 rounded-xl shadow-lg shadow-amber-500/25 border border-amber-400/40 text-sm transition-all duration-200 hover:scale-[1.01]"
        >
          <Link href="/dashboard/settings/payment" className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" />
            Nâng cấp gói để mở khóa ngay
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>

        <Button
          asChild
          variant="ghost"
          className="w-full text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 text-xs font-medium"
        >
          <Link href="/dashboard/settings/payment">
            Xem bảng so sánh tính năng các gói →
          </Link>
        </Button>
      </div>
    </div>
  );

  if (mode === 'card') {
    return <div className={cn('p-4 sm:p-8 flex items-center justify-center', className)}>{LockCard}</div>;
  }

  // mode === 'blur': Render children behind frosted blurred overlay
  return (
    <div className={cn('relative w-full min-h-[500px] overflow-hidden rounded-2xl', className)}>
      {/* Blurred background content */}
      <div
        className="pointer-events-none select-none filter blur-[8px] opacity-35 transition-all duration-300"
        aria-hidden="true"
        tabIndex={-1}
      >
        {children}
      </div>

      {/* Dark frosted overlay with centered lock card */}
      <div className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
        {LockCard}
      </div>
    </div>
  );
}

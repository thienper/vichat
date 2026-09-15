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
        <div className={cn('p-12 flex flex-col items-center justify-center gap-3 text-muted-foreground', className)}>
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <span className="text-xs font-semibold text-muted-foreground">Đang kiểm tra quyền tính năng...</span>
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
    'Tính năng này thuộc các gói trả phí. Nâng cấp ngay để tối ưu hóa quy trình bán hàng và tự động hóa CSKH.';

  const defaultBenefits = [
    `Toàn quyền sử dụng tính năng ${title} không giới hạn`,
    'Tăng hạn mức kết nối kênh, nhân viên & quota AI hàng tháng',
    'Hỗ trợ kỹ thuật ưu tiên 24/7 & công nghệ chống khóa tài khoản đa kênh',
  ];

  const displayBenefits = benefits && benefits.length > 0 ? benefits : defaultBenefits;
  const currentPackageName = data?.package?.name || 'Gói Miễn Phí';

  const LockCard = (
    <div className="relative max-w-md w-full mx-auto p-6 overflow-hidden border border-border/80 bg-card text-card-foreground shadow-2xl rounded-3xl transition-colors duration-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
      {/* Decorative Top Glow — Brand Primary Ambient */}
      <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-primary/15 via-primary/5 to-transparent pointer-events-none" />

      {/* Top Bar: Icon & Badge */}
      <div className="flex items-center gap-3 relative z-10">
        <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shadow-xs shrink-0">
          <Lock className="w-5 h-5" strokeWidth={2.2} />
        </div>
        <Badge className="bg-primary/10 text-primary border border-primary/25 px-2.5 py-1 font-bold text-[11px] tracking-wide rounded-full flex items-center gap-1.5 shadow-none">
          <Sparkles className="w-3 h-3 text-primary" />
          GÓI TRẢ PHÍ (PRO)
        </Badge>
      </div>

      {/* Title & Description */}
      <div className="text-left space-y-2 relative z-10">
        <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-1.5 flex-wrap">
          Mở khóa <span className="text-primary font-extrabold">{title}</span>
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
      </div>

      {/* Value Proposition Checklist */}
      <div className="bg-muted/40 border border-border/70 rounded-2xl p-4 space-y-2.5 text-left relative z-10">
        <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-primary" /> Quyền lợi khi nâng cấp:
        </div>
        <ul className="text-xs text-foreground space-y-2.5">
          {displayBenefits.map((benefit, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Current Package Indicator */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-primary/5 border border-primary/15 rounded-2xl text-xs relative z-10">
        <span className="text-muted-foreground">Gói hiện tại của bạn:</span>
        <span className="font-bold text-primary uppercase tracking-wide">
          {currentPackageName}
        </span>
      </div>

      {/* Actions CTA */}
      <div className="flex flex-col gap-2 pt-1 relative z-10">
        <Button
          asChild
          className="w-full bg-gradient-to-r from-primary via-indigo-600 to-primary hover:opacity-95 text-white font-bold h-11 rounded-xl shadow-md shadow-primary/25 text-xs sm:text-sm transition-all duration-200 active:scale-[0.99]"
        >
          <Link href="/dashboard/settings/payment" className="flex items-center justify-center gap-2">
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
          <Link href="/dashboard/settings/payment">
            Xem chi tiết các gói &amp; bảng giá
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

      {/* Frosted overlay with centered lock card */}
      <div className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-xs overflow-y-auto">
        {LockCard}
      </div>
    </div>
  );
}

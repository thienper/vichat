'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { usePackageFeatures } from '@/components/providers/PackageFeaturesProvider';
import { FeatureGate } from '@/components/common/FeatureGate';
import { Loader2 } from 'lucide-react';

interface FeatureRouteMap {
  path: string;
  featureKey: string;
}

const STATIC_FEATURE_ROUTES: FeatureRouteMap[] = [
  { path: '/dashboard/settings/ai', featureKey: 'ai' },
  { path: '/dashboard/broadcast', featureKey: 'broadcast' },
  { path: '/dashboard/reminders', featureKey: 'reminders' },
  { path: '/dashboard/tasks', featureKey: 'taskAssignment' },
  { path: '/dashboard/settings/business-hours', featureKey: 'businessHours' },
  { path: '/dashboard/settings/sla', featureKey: 'sla' },
  { path: '/dashboard/trash', featureKey: 'trash' },
  { path: '/dashboard/settings/staff', featureKey: 'advancedStaff' },
  { path: '/dashboard/products', featureKey: 'products' },
  { path: '/dashboard/scan', featureKey: 'scanDocument' },
  { path: '/dashboard/content-studio', featureKey: 'contentStudio' },
  { path: '/dashboard/watermark', featureKey: 'watermark' },
  { path: '/dashboard/google-business', featureKey: 'googleBusiness' },
  { path: '/dashboard/youtube', featureKey: 'youtubeAuto' },
  { path: '/dashboard/reports', featureKey: 'analytics' },
  { path: '/dashboard/settings/anti-ban', featureKey: 'antiban' },
  { path: '/dashboard/settings/orders', featureKey: 'inventory' },
];

/**
 * DashboardRouteGuard
 * Bảo vệ tất cả các route trong /dashboard dựa trên phân quyền gói cước.
 * Nếu tài khoản (vd: gói Free) truy cập trực tiếp URL của một trang bị khóa,
 * component sẽ chặn hiển thị nội dung và render giao diện FeatureGate với nút nâng cấp.
 */
export function DashboardRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, loading, isEnabled } = usePackageFeatures();

  // Tạo danh sách route cần bảo vệ: gộp tĩnh và động từ data.registry.features
  const protectedRoutes = useMemo(() => {
    const list: FeatureRouteMap[] = [...STATIC_FEATURE_ROUTES];
    const seen = new Set(list.map((r) => r.path));

    for (const f of data?.registry?.features ?? []) {
      if (f.menuPath && !f.core && !seen.has(f.menuPath)) {
        list.push({ path: f.menuPath, featureKey: f.key });
        seen.add(f.menuPath);
      }
    }

    // Sắp xếp giảm dần theo độ dài path để match tiền tố dài nhất trước
    return list.sort((a, b) => b.path.length - a.path.length);
  }, [data]);

  // Tìm feature tương ứng với URL hiện tại
  const matchedRoute = useMemo(() => {
    if (!pathname) return null;
    return (
      protectedRoutes.find(
        (r) => pathname === r.path || pathname.startsWith(r.path + '/'),
      ) ?? null
    );
  }, [pathname, protectedRoutes]);

  // Nếu route cần bảo vệ và context đang load thông tin gói cước -> Hiện loader tránh flash nội dung
  if (matchedRoute && loading) {
    return (
      <div className="flex-1 h-full w-full flex flex-col items-center justify-center gap-3 p-8 bg-background">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
        <span className="text-xs font-semibold text-muted-foreground">
          Đang xác thực quyền truy cập tính năng...
        </span>
      </div>
    );
  }

  // Nếu route thuộc 1 tính năng và tính năng đó đang BỊ KHÓA trong gói cước
  if (matchedRoute && !isEnabled(matchedRoute.featureKey)) {
    return (
      <div className="flex-1 h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex items-center justify-center bg-slate-950/40">
        <FeatureGate featureKey={matchedRoute.featureKey} mode="card" />
      </div>
    );
  }

  // Đủ quyền truy cập -> Render bình thường
  return <>{children}</>;
}

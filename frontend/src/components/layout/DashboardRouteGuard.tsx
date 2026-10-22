'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { usePackageFeatures } from '@/components/providers/PackageFeaturesProvider';
import { FeatureGate } from '@/components/common/FeatureGate';
import { Loader2, ShieldAlert } from 'lucide-react';
import { AuthService, UserProfile, USER_PROFILE_UPDATED_EVENT } from '@/services/auth.service';
import { isOrgOwner } from '@/lib/staff-performance';

/** Route chỉ dành cho chủ doanh nghiệp (orgadmin) — manager/staff bị chặn. */
const OWNER_ONLY_ROUTES: { path: string; title: string }[] = [
  { path: '/dashboard/staff-performance', title: 'Hiệu suất nhân viên' },
];

interface FeatureRouteMap {
  path: string;
  featureKey: string;
}

interface PermissionRouteMap {
  path: string;
  permissionKey: string;
  title: string;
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
  { path: '/dashboard/content-studio', featureKey: 'contentStudio' },
  { path: '/dashboard/watermark', featureKey: 'watermark' },
  { path: '/dashboard/google-business', featureKey: 'googleBusiness' },
  { path: '/dashboard/youtube', featureKey: 'youtubeAuto' },
  { path: '/dashboard/reports', featureKey: 'analytics' },
  { path: '/dashboard/settings/anti-ban', featureKey: 'antiban' },
  { path: '/dashboard/settings/orders', featureKey: 'inventory' },
];

const PERMISSION_ROUTES: PermissionRouteMap[] = [
  { path: '/dashboard/inbox', permissionKey: 'inbox', title: 'Hộp thư hội thoại' },
  { path: '/dashboard/orders', permissionKey: 'orders', title: 'Quản lý Đơn hàng' },
  { path: '/dashboard/reminders', permissionKey: 'reminders', title: 'Nhắc việc' },
  { path: '/dashboard/reports', permissionKey: 'reports', title: 'Báo cáo & Thống kê' },
  { path: '/dashboard/tickets', permissionKey: 'tickets', title: 'Hỗ trợ & Ticket' },
  { path: '/dashboard/customers', permissionKey: 'customers', title: 'Quản lý Khách hàng' },
  { path: '/dashboard/tasks', permissionKey: 'tasks', title: 'Giao việc & Phân công' },
  { path: '/dashboard/settings/business-hours', permissionKey: 'business_hours', title: 'Giờ làm việc' },
  { path: '/dashboard/settings/sla', permissionKey: 'sla', title: 'SLA phản hồi' },
  { path: '/dashboard/settings/channels', permissionKey: 'channels', title: 'Cấu hình Kênh kết nối' },
  { path: '/dashboard/trash', permissionKey: 'trash', title: 'Thùng rác' },
  { path: '/dashboard/quick-replies', permissionKey: 'quick_replies', title: 'Trả lời nhanh' },
  { path: '/dashboard/products', permissionKey: 'products', title: 'Kho sản phẩm' },
  { path: '/dashboard/watermark', permissionKey: 'watermark', title: 'Đóng dấu Watermark' },
  { path: '/dashboard/guides', permissionKey: 'guides', title: 'Hướng dẫn sử dụng' },
  { path: '/dashboard/tags', permissionKey: 'tags', title: 'Quản lý Thẻ nhãn' },
  { path: '/dashboard/settings/staff', permissionKey: 'staff', title: 'Quản lý Nhân viên' },
  { path: '/dashboard/settings/payment', permissionKey: 'payment', title: 'Gói cước & Thanh toán' },
  { path: '/dashboard/settings/ai', permissionKey: 'ai', title: 'Cấu hình Trợ lý AI' },
  { path: '/dashboard/broadcast', permissionKey: 'broadcast', title: 'Gửi tin & Tự động' },
  { path: '/dashboard/settings/anti-ban', permissionKey: 'antiban', title: 'Chống khóa tài khoản' },
  { path: '/dashboard', permissionKey: 'dashboard', title: 'Tổng quan Dashboard' },
];

/**
 * DashboardRouteGuard
 * Bảo vệ tất cả các route trong /dashboard:
 * 1. Phân quyền gói cước (Package features).
 * 2. Phân quyền vai trò/nhân viên (Staff permissions).
 */
export function DashboardRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, loading, isEnabled } = usePackageFeatures();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => AuthService.getUser());

  useEffect(() => {
    const handleProfileUpdate = () => {
      setCurrentUser(AuthService.getUser());
    };
    window.addEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdate);
    window.addEventListener('storage', handleProfileUpdate);
    return () => {
      window.removeEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdate);
      window.removeEventListener('storage', handleProfileUpdate);
    };
  }, []);

  // Tạo danh sách route cần bảo vệ theo gói cước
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

  // Kiểm tra quyền của nhân viên/quản lý với URL hiện tại
  const matchedPermission = useMemo(() => {
    if (!pathname) return null;
    const sorted = [...PERMISSION_ROUTES].sort((a, b) => b.path.length - a.path.length);
    for (const r of sorted) {
      if (r.path === '/dashboard') {
        if (pathname === '/dashboard') return r;
      } else if (pathname === r.path || pathname.startsWith(r.path + '/')) {
        return r;
      }
    }
    return null;
  }, [pathname]);

  const hasPermission = useCallback(
    (permissionKey: string): boolean => {
      if (!currentUser) return true;
      const role = (currentUser.role || '').toLowerCase();
      if (role === 'orgadmin' || role === 'org_admin' || role === 'admin') return true;

      if (currentUser.effectivePermissions && Array.isArray(currentUser.effectivePermissions)) {
        return currentUser.effectivePermissions.includes(permissionKey);
      }
      if (currentUser.permissions && Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0) {
        return currentUser.permissions.includes(permissionKey);
      }
      if (role === 'manager') {
        return permissionKey !== 'payment';
      }
      const defaultStaff = [
        'inbox',
        'orders',
        'reminders',
        'tickets',
        'customers',
        'tasks',
        'quick_replies',
        'products',
        'watermark',
        'guides',
        'tags',
      ];
      return defaultStaff.includes(permissionKey);
    },
    [currentUser],
  );

  // Nếu route cần bảo vệ và context đang load thông tin gói cước -> Hiện loader tránh flash nội dung
  if (matchedRoute && loading) {
    return (
      <div className="flex-1 h-full w-full flex flex-col items-center justify-center gap-3 p-8 bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <span className="text-xs font-semibold text-muted-foreground">
          Đang xác thực quyền truy cập tính năng...
        </span>
      </div>
    );
  }

  // 0. Route chỉ dành cho chủ doanh nghiệp
  const ownerOnlyRoute = pathname
    ? OWNER_ONLY_ROUTES.find((r) => pathname === r.path || pathname.startsWith(r.path + '/'))
    : undefined;
  if (ownerOnlyRoute && currentUser && !isOrgOwner(currentUser)) {
    return (
      <div className="flex-1 h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex items-center justify-center bg-slate-50/50">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 max-w-md w-full text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Không có quyền truy cập</h3>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Trang <strong className="text-slate-800 font-semibold">{ownerOnlyRoute.title}</strong> chỉ dành cho Chủ doanh nghiệp.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Link
              href="/dashboard/inbox"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition shadow-xs"
            >
              <span>Về Hộp thư</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 1. Kiểm tra quyền nhân viên (Staff permission check)
  if (matchedPermission && !hasPermission(matchedPermission.permissionKey)) {
    return (
      <div className="flex-1 h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex items-center justify-center bg-slate-50/50">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 max-w-md w-full text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Không có quyền truy cập
          </h3>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Tài khoản của bạn chưa được cấp quyền truy cập tính năng{' '}
            <strong className="text-slate-800 font-semibold">{matchedPermission.title}</strong>. Vui lòng liên hệ Quản trị viên của doanh nghiệp để được phân quyền.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Link
              href="/dashboard/inbox"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition shadow-xs"
            >
              <span>Về Hộp thư</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Nếu route thuộc 1 tính năng và tính năng đó đang BỊ KHÓA trong gói cước
  if (matchedRoute && !isEnabled(matchedRoute.featureKey)) {
    return (
      <div className="flex-1 h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex items-center justify-center bg-background/50">
        <FeatureGate featureKey={matchedRoute.featureKey} mode="card" />
      </div>
    );
  }

  // Đủ quyền truy cập -> Render bình thường
  return <>{children}</>;
}

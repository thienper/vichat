'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import { AuthService } from '@/services/auth.service';
import { PackageFeaturesProvider } from '@/components/providers/PackageFeaturesProvider';
import { DashboardRouteGuard } from '@/components/layout/DashboardRouteGuard';
import { Loader2 } from 'lucide-react';

import { getInboxSocket } from '@/lib/socket';

import { MobileNavProvider } from '@/components/layout/MobileNavContext';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const checkAuth = async () => {
      // 1. Kiểm tra nhanh token cục bộ
      if (!AuthService.isAuthenticated()) {
        router.replace('/login');
        return;
      }

      // 2. Xác thực trạng thái tài khoản trực tiếp với backend (/user/me)
      const profile = await AuthService.validateSession();
      if (isCancelled) return;

      if (!profile) {
        // Tài khoản đã bị khóa hoặc token không hợp lệ
        router.replace('/login?error=blocked');
        return;
      }

      // 3. Khởi tạo kết nối Socket để nhận realtime sự kiện (vd: admin bấm khóa)
      getInboxSocket();
      setAuthorized(true);
    };

    checkAuth();

    return () => {
      isCancelled = true;
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="h-screen w-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <span className="text-xs font-bold text-muted-foreground">Đang xác thực phiên làm việc...</span>
      </div>
    );
  }

  return (
    <PackageFeaturesProvider>
      <MobileNavProvider>
        <div
          data-dashboard="true"
          data-lenis-prevent="true"
          className="flex h-[calc(100vh-var(--banner-top-offset,0px))] max-h-[calc(100vh-var(--banner-top-offset,0px))] min-h-0 flex-1 overflow-hidden bg-background text-foreground transition-colors duration-200 font-sans"
        >
          <Sidebar />
          <div className="flex-1 min-h-0 flex flex-col min-w-0 overflow-hidden bg-background font-sans">
            <DashboardRouteGuard>{children}</DashboardRouteGuard>
          </div>
        </div>
      </MobileNavProvider>
    </PackageFeaturesProvider>
  );
}

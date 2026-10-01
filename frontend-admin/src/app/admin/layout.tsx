'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import AdminSidebar from '@/components/layout/AdminSidebar';
import AdminTopbar from '@/components/layout/AdminTopbar';
import CampaignProgressWidget from '@/components/CampaignProgressWidget';
import { AdminApiService } from '@/services/admin-api.service';

import { MobileNavProvider } from '@/components/layout/MobileNavContext';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!AdminApiService.isAuthenticated()) {
      router.replace('/login');
    } else {
      setAuthorized(true);
    }
  }, [router]);

  if (!authorized) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center gap-3 text-white">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
        <span className="text-xs font-bold text-slate-400">
          Đang xác thực quyền SuperAdmin ViChat...
        </span>
      </div>
    );
  }

  return (
    <MobileNavProvider>
      <div className="flex h-screen overflow-hidden bg-slate-50/50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <Toaster
          position="top-right"
          toastOptions={{
            className: '!bg-slate-900 !text-white !border !border-slate-800 !rounded-2xl !text-xs !shadow-2xl',
            duration: 3500,
          }}
        />
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50/50 dark:bg-[#090D16]">
          <AdminTopbar />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6 md:space-y-8 max-w-[1600px] w-full mx-auto">
            {children}
          </main>
        </div>
        <CampaignProgressWidget />
      </div>
    </MobileNavProvider>
  );
}


'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function FacebookConfigPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/settings/channels?tab=facebook');
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500 text-sm font-medium space-y-3">
      <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
      <p>Đang chuyển hướng tới trang Tài khoản kênh & Cấu hình Facebook...</p>
    </div>
  );
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AdminApiService } from '@/services/admin-api.service';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    if (AdminApiService.isAuthenticated()) {
      router.replace('/admin');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return null;
}

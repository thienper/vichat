'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import BannerForm, { BannerFormData } from '@/components/banner/BannerForm';
import { AdminApiService } from '@/services/admin-api.service';
import { AdminBanner } from '../../page';
import toast from 'react-hot-toast';

export default function EditBannerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [initialData, setInitialData] = useState<BannerFormData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBanner() {
      if (!params?.id) return;
      try {
        setLoading(true);
        const banner = await AdminApiService.get<AdminBanner>(`/admin/banners/${params.id}`);
        if (banner) {
          setInitialData({
            title: banner.title,
            description: banner.description || '',
            type: banner.type || 'image_gif',
            imageUrl: banner.imageUrl || '',
            fallbackImageUrl: banner.fallbackImageUrl || '',
            sliderImages: banner.sliderImages || [],
            sliderInterval: banner.sliderInterval || 4,
            marqueeText: banner.marqueeText || '',
            marqueeSpeed: banner.marqueeSpeed || 25,
            backgroundColor: banner.backgroundColor || '#0F172A',
            textColor: banner.textColor || '#FFFFFF',
            ctaText: banner.ctaText || '',
            ctaLink: banner.ctaLink || '',
            linkUrl: banner.linkUrl || '',
            position: (banner.position as any) || 'top_header',
            targetAudience: banner.targetAudience || 'all',
            priority: banner.priority || 0,
            isActive: banner.isActive,
            closeable: banner.closeable !== undefined ? banner.closeable : true,
            autoCloseSeconds: banner.autoCloseSeconds || 0,
            dismissPolicy: (banner as any).dismissPolicy || 'always_reload',
            dismissCooldownMinutes: (banner as any).dismissCooldownMinutes || 1440,
            targetPagesMode: (banner as any).targetPagesMode || 'all',
            targetUrls: (banner as any).targetUrls || [],
            startDate: banner.startDate ? banner.startDate.substring(0, 16) : '',
            endDate: banner.endDate ? banner.endDate.substring(0, 16) : '',
            displayTimeRange: banner.displayTimeRange || '08:00-22:00',
            daysOfWeek: banner.daysOfWeek || [0, 1, 2, 3, 4, 5, 6],
          });


        }
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Không thể tải thông tin banner');
        router.push('/admin/banners');
      } finally {
        setLoading(false);
      }
    }
    loadBanner();
  }, [params?.id, router]);

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-slate-400">
        Đang tải thông tin banner...
      </div>
    );
  }

  if (!initialData) {
    return null;
  }

  return <BannerForm initialData={initialData} bannerId={params.id} />;
}

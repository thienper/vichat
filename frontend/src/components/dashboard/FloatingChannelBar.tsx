'use client';

import React from 'react';
import PlatformLogo from '@/components/common/PlatformLogo';
import { Sparkles, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface FloatingChannelBarProps {
  className?: string;
}

const channels = [
  { id: 'zalo', name: 'Zalo', sub: 'Cá Nhân & OA', status: 'Hoạt động', delay: '0s', duration: '3.2s' },
  { id: 'facebook', name: 'Facebook', sub: 'Fanpage & Msg', status: 'Hoạt động', delay: '0.4s', duration: '3.6s' },
  { id: 'instagram', name: 'Instagram', sub: 'Direct & Feed', status: 'Hoạt động', delay: '0.8s', duration: '3.4s' },
  { id: 'shopee', name: 'Shopee', sub: 'Gian hàng & Chat', status: 'Hoạt động', delay: '0.2s', duration: '3.8s' },
  { id: 'telegram', name: 'Telegram', sub: 'Bot & Group', status: 'Hoạt động', delay: '0.6s', duration: '3.3s' },
  { id: 'tiktok', name: 'TikTok', sub: 'Shop & DM', status: 'Hoạt động', delay: '1s', duration: '3.5s' },
];

export default function FloatingChannelBar({ className = '' }: FloatingChannelBarProps) {
  return (
    <div className={`p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden ${className}`}>
      
      {/* Background soft ambient radial light */}
      <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-80 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        
        {/* Left Title Info */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-extrabold font-heading text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Đồng Bộ Đa Kênh Tức Thì (6 Nền Tảng)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            AI Co-pilot tự động gom và phản hồi hội thoại 24/7 từ tất cả các kênh dưới đây:
          </p>
        </div>

        {/* Right Floating Channel Cards Cluster */}
        <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 scrollbar-none sm:flex-wrap">
          {channels.map((ch) => (
            <div
              key={ch.id}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
              style={{
                animation: `floatY ${ch.duration} ease-in-out ${ch.delay} infinite`,
              }}
            >
              <PlatformLogo platform={ch.id} size="md" className="group-hover:scale-110 transition-transform shadow-xs" showBadge />
              <div className="text-left">
                <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight group-hover:text-primary transition-colors">
                  {ch.name}
                </div>
                <div className="text-[9px] text-slate-400 font-medium leading-none">
                  {ch.sub}
                </div>
              </div>
            </div>
          ))}

          <Link
            href="/dashboard/settings/channels"
            className="flex items-center gap-1 text-xs font-bold text-primary hover:underline px-2 py-1.5 ml-1"
          >
            <span>Thêm kênh</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
}

'use client';

import React from 'react';

export type PlatformType = 'zalo' | 'facebook' | 'instagram' | 'shopee' | 'telegram' | 'tiktok' | 'fb' | 'tele' | 'ig' | string;

interface PlatformLogoProps {
  platform: PlatformType;
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showBadge?: boolean;
}

const logoMap: Record<string, { src: string; name: string }> = {
  zalo: { src: '/images/zalo.jpg', name: 'Zalo' },
  zalo_oa: { src: '/images/zalo.jpg', name: 'Zalo OA' },
  zalo_personal: { src: '/images/zalo.jpg', name: 'Zalo Cá Nhân' },
  facebook: { src: '/images/facebook.jpg', name: 'Facebook' },
  fb: { src: '/images/facebook.jpg', name: 'Facebook' },
  facebook_page: { src: '/images/facebook.jpg', name: 'Facebook Fanpage' },
  fb_official: { src: '/images/facebook.jpg', name: 'Facebook' },
  messenger: { src: '/images/facebook.jpg', name: 'Messenger' },
  instagram: { src: '/images/instagram.jpg', name: 'Instagram' },
  ig: { src: '/images/instagram.jpg', name: 'Instagram' },
  shopee: { src: '/images/shopee.jpg', name: 'Shopee' },
  telegram: { src: '/images/telegram.jpg', name: 'Telegram' },
  tele: { src: '/images/telegram.jpg', name: 'Telegram' },
  telegram_bot: { src: '/images/telegram.jpg', name: 'Telegram Bot' },
  tiktok: { src: '/images/tiktok.jpg', name: 'TikTok' },
  tiktok_shop: { src: '/images/tiktok.jpg', name: 'TikTok Shop' },
};

const sizeStyles = {
  '2xs': 'w-3.5 h-3.5 rounded-[3px]',
  xs: 'w-4 h-4 rounded-[4px]',
  sm: 'w-5 h-5 rounded-[6px]',
  md: 'w-7 h-7 rounded-[8px]',
  lg: 'w-10 h-10 rounded-[12px]',
  xl: 'w-12 h-12 rounded-[14px]',
};

export default function PlatformLogo({
  platform,
  size = 'md',
  className = '',
  showBadge = false,
}: PlatformLogoProps) {
  const normalizedKey = (platform || '').toLowerCase().trim();
  const info = logoMap[normalizedKey] || {
    src: '/images/logo-vichat-Photoroom.png',
    name: platform || 'Kênh',
  };

  const imgSizeClass = sizeStyles[size] || sizeStyles.md;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden shadow-xs select-none ${imgSizeClass} ${className}`}>
      <img
        src={info.src}
        alt={info.name}
        className="w-full h-full object-cover rounded-[inherit] transition-transform duration-200 hover:scale-105"
        loading="lazy"
      />
      {showBadge && (
        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
      )}
    </div>
  );
}

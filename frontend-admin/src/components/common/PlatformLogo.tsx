'use client';

import React from 'react';

export type PlatformType =
  | 'zalo'
  | 'zalo_oa'
  | 'zalo_personal'
  | 'facebook'
  | 'fb'
  | 'facebook_page'
  | 'fb_official'
  | 'messenger'
  | 'instagram'
  | 'ig'
  | 'shopee'
  | 'telegram'
  | 'tele'
  | 'telegram_bot'
  | 'tiktok'
  | 'tiktok_shop'
  | string;

interface PlatformLogoProps {
  platform: PlatformType;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showBadge?: boolean;
}

const logoMap: Record<string, { src: string; name: string; color: string }> = {
  zalo: { src: '/images/zalo.jpg', name: 'Zalo OA', color: '#0068FF' },
  zalo_oa: { src: '/images/zalo.jpg', name: 'Zalo OA', color: '#0068FF' },
  zalo_personal: { src: '/images/zalo.jpg', name: 'Zalo Cá Nhân', color: '#0068FF' },
  facebook: { src: '/images/facebook.jpg', name: 'Facebook Fanpage', color: '#1877F2' },
  fb: { src: '/images/facebook.jpg', name: 'Facebook Fanpage', color: '#1877F2' },
  facebook_page: { src: '/images/facebook.jpg', name: 'Facebook Fanpage', color: '#1877F2' },
  fb_official: { src: '/images/facebook.jpg', name: 'Facebook Fanpage', color: '#1877F2' },
  messenger: { src: '/images/facebook.jpg', name: 'Messenger', color: '#0084FF' },
  instagram: { src: '/images/instagram.jpg', name: 'Instagram', color: '#E1306C' },
  ig: { src: '/images/instagram.jpg', name: 'Instagram', color: '#E1306C' },
  shopee: { src: '/images/shopee.jpg', name: 'Shopee Chat', color: '#EE4D2D' },
  telegram: { src: '/images/telegram.jpg', name: 'Telegram Bot', color: '#229ED9' },
  tele: { src: '/images/telegram.jpg', name: 'Telegram Bot', color: '#229ED9' },
  telegram_bot: { src: '/images/telegram.jpg', name: 'Telegram Bot', color: '#229ED9' },
  tiktok: { src: '/images/tiktok.jpg', name: 'TikTok Shop', color: '#000000' },
  tiktok_shop: { src: '/images/tiktok.jpg', name: 'TikTok Shop', color: '#000000' },
};

const sizeStyles = {
  xs: 'w-5 h-5 rounded-md',
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-13 h-13 rounded-2xl',
  xl: 'w-16 h-16 rounded-2xl',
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
    color: '#7C3AED',
  };

  const imgSizeClass = sizeStyles[size] || sizeStyles.md;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}>
      <img
        src={info.src}
        alt={info.name}
        className={`${imgSizeClass} object-cover shadow-sm transition-transform duration-200 hover:scale-105`}
        loading="lazy"
      />
      {showBadge && (
        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 shadow-sm" />
      )}
    </div>
  );
}

export function getPlatformMeta(platform: string) {
  const normalizedKey = (platform || '').toLowerCase().trim();
  return (
    logoMap[normalizedKey] || {
      src: '/images/logo-vichat-Photoroom.png',
      name: platform || 'Kênh',
      color: '#7C3AED',
    }
  );
}

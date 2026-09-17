import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ViChat — Quản Lý Hội Thoại Đa Kênh',
    short_name: 'ViChat',
    description: 'Nền tảng SaaS hợp nhất đa kênh chat (Facebook, Zalo, Telegram, TikTok, LiveChat) tích hợp AI tư vấn tự động',
    start_url: '/dashboard?src=pwa',
    scope: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#2563eb',
    orientation: 'portrait-primary',
    categories: ['business', 'productivity', 'utilities'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/images/logo-vichat-Photoroom.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    shortcuts: [
      {
        name: 'Hộp thư đa kênh (Inbox)',
        short_name: 'Inbox',
        description: 'Mở hòm thư quản lý trò chuyện khách hàng',
        url: '/dashboard/inbox',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Tải & Cài đặt Mobile App',
        short_name: 'Cài đặt App',
        description: 'Mở giao diện hướng dẫn cài đặt ứng dụng PWA',
        url: '/dashboard/install',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
    ],
  };
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Inbox,
  Kanban,
  BarChart3,
  Users,
  ClipboardList,
  Link2,
  Zap,
  Package,
  ScanLine,
  Globe,
  Droplets,
  Building2,
  PlayCircle,
  BookOpen,
  Tag,
  UserCog,
  CreditCard,
  Bot,
  Send,
  ShoppingCart,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface MenuItem {
  icon: React.ElementType;
  label: string;
  href: string;
  badge?: number;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: 'CHÍNH',
    items: [
      { icon: LayoutDashboard, label: 'Tổng quan', href: '/dashboard' },
      { icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox', badge: 18 },
      { icon: Kanban, label: 'Pipeline KH', href: '/dashboard/pipeline' },
      { icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports' },
    ],
  },
  {
    title: 'QUẢN LÝ',
    items: [
      { icon: Users, label: 'Khách hàng', href: '/dashboard/customers' },
      { icon: ClipboardList, label: 'Giao việc', href: '/dashboard/tasks' },
      { icon: Link2, label: 'Tài khoản kênh', href: '/dashboard/settings/channels' },
    ],
  },
  {
    title: 'CÔNG CỤ',
    items: [
      { icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies' },
      { icon: Package, label: 'Sản phẩm', href: '/dashboard/products' },
      { icon: ScanLine, label: 'Scan tài liệu', href: '/dashboard/scan' },
      { icon: Globe, label: 'Đăng Facebook', href: '/dashboard/content-studio' },
      { icon: Droplets, label: 'Watermark', href: '/dashboard/watermark' },
      { icon: Building2, label: 'Google Business', href: '/dashboard/google-business' },
      { icon: PlayCircle, label: 'Đăng YouTube', href: '/dashboard/youtube' },
    ],
  },
  {
    title: 'HƯỚNG DẪN',
    items: [
      { icon: BookOpen, label: 'Hướng dẫn sử dụng', href: '/dashboard/guides' },
      { icon: Tag, label: 'Nhãn', href: '/dashboard/tags' },
    ],
  },
  {
    title: 'QUẢN TRỊ',
    items: [
      { icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff' },
      { icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment' },
      { icon: Bot, label: 'Trợ lý AI', href: '/dashboard/settings/ai' },
      { icon: Send, label: 'Gửi tin & Tự động', href: '/dashboard/broadcast' },
      { icon: ShoppingCart, label: 'Hệ thống đơn hàng', href: '/dashboard/settings/orders' },
      { icon: Settings, label: 'Cấu hình Facebook', href: '/dashboard/settings/facebook' },
      { icon: ShieldAlert, label: 'Chống khóa TK', href: '/dashboard/settings/anti-ban' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-[270px] h-screen bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col shrink-0 relative z-50 select-none shadow-xs transition-colors duration-200">
      {/* Header Logo section - Fixed h-16 matching Topbar exactly */}
      <Link href="/dashboard" className="h-16 flex items-center gap-3.5 px-5 border-b border-slate-200/80 dark:border-slate-800 shrink-0 no-underline group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
          <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight truncate leading-tight">
            VieChat
          </span>
          <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 mt-0.5 tracking-wide uppercase">
            Platform Đa Kênh AI
          </span>
        </div>
      </Link>

      {/* Navigation — scrollable */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 space-y-3">
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-0.5">
            {group.title && (
              <div className="px-3 pt-2 pb-1 text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl
                    text-xs font-bold transition-all duration-150 no-underline cursor-pointer mb-0.5
                    ${active
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/25 font-extrabold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 font-semibold'
                    }
                  `}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <span className="flex-1 truncate leading-snug">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${active
                        ? 'bg-white text-violet-700 shadow-xs'
                        : 'bg-rose-500 text-white shadow-xs'
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

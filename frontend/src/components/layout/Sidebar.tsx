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
  MessageSquare,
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
    <aside className="w-[270px] h-screen bg-white border-r border-slate-200 flex flex-col shrink-0 relative z-50 select-none shadow-sm">
      {/* Header Logo section - Matches design image 1 */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100">
        <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-primary-500 shadow-sm shrink-0">
          <ShieldCheck className="w-6 h-6 stroke-[2.2px]" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[15px] font-bold text-slate-800 tracking-tight truncate leading-tight">
            VIECHAT
          </span>
          <span className="text-[12px] font-semibold text-primary-500 mt-0.5 tracking-wide">
            Quản lý tin nhắn tập trung
          </span>
        </div>
      </div>

      {/* Navigation — scrollable */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3">
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="mb-2">
            {group.title && (
              <div className="px-3 pt-3 pb-1.5 text-[11px] font-bold text-slate-400 tracking-wider uppercase">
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
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl mb-1
                    text-[14.5px] transition-all duration-150 no-underline
                    ${active
                      ? 'bg-primary-500 text-white font-bold shadow-md shadow-blue-500/25'
                      : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 font-bold'
                    }
                  `}
                >
                  <Icon
                    className={`w-[20px] h-[20px] shrink-0 ${active ? 'text-white' : 'text-slate-700'}`}
                    strokeWidth={active ? 2.5 : 2.2}
                  />
                  <span className="flex-1 truncate leading-snug">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${active
                        ? 'bg-white text-primary-600 shadow-sm'
                        : 'bg-red-500 text-white animate-pulse'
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

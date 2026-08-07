'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  Trash2,
} from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';
import { getInboxSocket } from '@/lib/socket';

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

const initialMenuGroups: MenuGroup[] = [
  {
    title: 'CHÍNH',
    items: [
      { icon: LayoutDashboard, label: 'Tổng quan', href: '/dashboard' },
      { icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox' },
      { icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports' },
    ],
  },
  {
    title: 'QUẢN LÝ',
    items: [
      { icon: Users, label: 'Khách hàng', href: '/dashboard/customers' },
      { icon: ClipboardList, label: 'Giao việc', href: '/dashboard/tasks' },
      { icon: Link2, label: 'Tài khoản kênh', href: '/dashboard/settings/channels' },
      { icon: Trash2, label: 'Thùng rác', href: '/dashboard/trash' },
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
      { icon: ShieldAlert, label: 'Chống khóa TK', href: '/dashboard/settings/anti-ban' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Fetch unread count một lần khi mount, sau đó cập nhật qua WebSocket
  const fetchUnreadCount = useCallback(async () => {
    try {
      const conversations = await FrontendInboxService.getConversations('all', 'all');
      const total = conversations.reduce((acc: number, conv: { unreadCount?: number }) => acc + (conv.unreadCount || 0), 0);
      setUnreadCount(total);
    } catch {
      // Suppress error
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Realtime: lắng nghe WebSocket để cập nhật badge tức thì
  useEffect(() => {
    const socket = getInboxSocket();

    const handleNewMessage = (msg: { direction?: string }) => {
      if (msg.direction === 'inbound') {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleConversationUpdated = () => {
      // Đồng bộ lại từ server để đảm bảo chính xác khi user đã đọc tin nhắn
      fetchUnreadCount();
    };

    socket.on('new_message', handleNewMessage);
    socket.on('conversation_updated', handleConversationUpdated);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('conversation_updated', handleConversationUpdated);
    };
  }, [fetchUnreadCount]);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-[270px] h-screen bg-[#0F172A] border-r border-slate-800 flex flex-col shrink-0 relative z-50 select-none shadow-xl transition-colors duration-200">
      {/* Header Logo section - Fixed h-16 matching Topbar exactly */}
      <Link href="/dashboard" className="h-16 flex items-center gap-3 px-5 border-b border-slate-800 shrink-0 no-underline group bg-[#090D16]/40">
        <img
          src="/images/logo-vichat-Photoroom.png"
          alt="ViChat Logo"
          className="w-9 h-9 object-contain shrink-0 rounded-xl shadow-md"
        />
        <div className="flex flex-col min-w-0">
          <span className="text-base font-extrabold text-white tracking-tight truncate leading-tight">
            ViChat
          </span>
          <span className="text-[11px] font-bold text-violet-400 mt-0.5 tracking-wide uppercase">
            Platform Đa Kênh AI
          </span>
        </div>
      </Link>

      {/* Navigation — scrollable */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 space-y-3">
        {initialMenuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-0.5">
            {group.title && (
              <div className="px-3 pt-2.5 pb-1 text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const isInbox = item.href === '/dashboard/inbox';
              const badgeCount = isInbox ? unreadCount : item.badge;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl
                    text-xs font-bold transition-all duration-150 no-underline cursor-pointer mb-0.5 group
                    ${active
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30 font-extrabold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white font-semibold'
                    }
                  `}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-slate-400 group-hover:text-violet-400'
                    }`}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <span className="flex-1 truncate leading-snug">{item.label}</span>
                  {badgeCount !== undefined && badgeCount > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${
                        active
                          ? 'bg-white text-violet-700 shadow-xs'
                          : 'bg-rose-500 text-white shadow-xs animate-pulse'
                      }`}
                    >
                      {badgeCount}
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

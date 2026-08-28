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
  PanelLeftClose,
  PanelLeftOpen,
  Clock,
  Timer,
  ListChecks,
} from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';
import { getInboxSocket } from '@/lib/socket';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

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
      { icon: ListChecks, label: 'Nhắc việc', href: '/dashboard/reminders' },
      { icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports' },
    ],
  },
  {
    title: 'QUẢN LÝ',
    items: [
      { icon: Users, label: 'Khách hàng', href: '/dashboard/customers' },
      { icon: ClipboardList, label: 'Giao việc', href: '/dashboard/tasks' },
      { icon: Clock, label: 'Giờ hành chính', href: '/dashboard/settings/business-hours' },
      { icon: Timer, label: 'SLA phản hồi', href: '/dashboard/settings/sla' },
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
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Read saved collapse state on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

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
    <aside
      className={cn(
        'h-[calc(100vh-var(--banner-top-offset,0px))] bg-slate-950 border-r border-slate-800/80 flex flex-col shrink-0 relative z-50 select-none transition-all duration-300 ease-in-out',
        isCollapsed ? 'w-[72px]' : 'w-[260px]'
      )}
    >
      {/* Header Logo & Collapse Toggle section */}
      <div className="h-16 flex items-center justify-between px-3.5 border-b border-slate-800/80 shrink-0 bg-slate-950/80">
        <Link href="/dashboard" className="flex items-center gap-3 no-underline group min-w-0 overflow-hidden">
          <img
            src="/images/logo-vichat-Photoroom.png"
            alt="ViChat Logo"
            className="w-8 h-8 object-contain shrink-0 rounded-lg"
          />
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 transition-opacity duration-200">
              <span className="text-sm font-bold text-slate-100 tracking-normal truncate leading-tight">
                ViChat
              </span>
              <span className="text-[10px] font-medium text-slate-400 mt-0.5 tracking-wider uppercase truncate">
                Omnichannel AI
              </span>
            </div>
          )}
        </Link>

        {/* Toggle Icon Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={toggleCollapse}
              variant="ghost"
              size="icon"
              aria-label={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              className="h-8 w-8 shrink-0 text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Navigation — scrollable */}
      <nav
        data-lenis-prevent="true"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-3"
      >
        {initialMenuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-0.5">
            {group.title && (
              isCollapsed ? (
                <Separator className="my-2 mx-2 w-auto bg-slate-800/80" />
              ) : (
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {group.title}
                </div>
              )
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const isInbox = item.href === '/dashboard/inbox';
              const badgeCount = isInbox ? unreadCount : item.badge;
              const hasBadge = badgeCount !== undefined && badgeCount > 0;

              const link = (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-xl text-xs font-medium transition-all duration-150 no-underline mb-1 group relative',
                    isCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5',
                    active
                      ? 'bg-primary text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0 transition-colors',
                      active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    )}
                    strokeWidth={active ? 2.25 : 1.75}
                  />
                  {!isCollapsed && (
                    <span className="flex-1 truncate leading-snug">{item.label}</span>
                  )}
                  {hasBadge && (
                    isCollapsed ? (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-rose-500 text-white flex items-center justify-center border-2 border-slate-950 shadow-xs">
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          'ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tracking-normal shadow-xs transition-colors',
                          active
                            ? 'bg-white text-primary font-bold'
                            : 'bg-rose-500 text-white'
                        )}
                      >
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    )
                  )}
                </Link>
              );

              if (!isCollapsed) return link;

              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}


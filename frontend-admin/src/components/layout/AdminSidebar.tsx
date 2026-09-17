'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BarChart3,
  Building2,
  CreditCard,
  Users,
  Image as ImageIcon,
  Mail,
  Bell,
  Bot,
  Settings,
  Shield,
  LifeBuoy,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarCheck,
  Newspaper,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MenuItem {
  icon: React.ElementType;
  label: string;
  href: string;
  badge?: string | number;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: 'CHÍNH',
    items: [
      { icon: LayoutDashboard, label: 'Tổng quan', href: '/admin' },
      { icon: BarChart3, label: 'Báo cáo nền tảng', href: '/admin/reports' },
    ],
  },
  {
    title: 'QUẢN LÝ DOANH NGHIỆP',
    items: [
      { icon: Building2, label: 'Doanh nghiệp (Tenants)', href: '/admin/tenants' },
      { icon: CreditCard, label: 'Gói & Thanh toán', href: '/admin/billing' },
      { icon: Users, label: 'Tài khoản người dùng', href: '/admin/accounts' },
    ],
  },
  {
    title: 'MARKETING & TRUYỀN THÔNG',
    items: [
      { icon: ImageIcon, label: 'Banner quảng cáo', href: '/admin/banners' },
      { icon: Newspaper, label: 'Quản lý Blog', href: '/admin/blogs' },
      { icon: CalendarCheck, label: 'Đặt lịch demo', href: '/admin/demo-bookings' },
      { icon: Mail, label: 'Chiến dịch Email', href: '/admin/email-campaigns' },
      { icon: Bell, label: 'Thông báo hệ thống', href: '/admin/notifications' },
    ],
  },
  {
    title: 'KỸ THUẬT & HỆ THỐNG',
    items: [
      { icon: Bot, label: 'Quản lý AI Platform', href: '/admin/ai' },
      { icon: Settings, label: 'Cấu hình hệ thống', href: '/admin/system' },
      { icon: Shield, label: 'Lịch sử thao tác', href: '/admin/audit-logs' },
    ],
  },
  {
    title: 'HỖ TRỢ KHÁCH HÀNG',
    items: [
      { icon: LifeBuoy, label: 'Tickets hỗ trợ', href: '/admin/tickets' },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_sidebar_collapsed');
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
        localStorage.setItem('admin_sidebar_collapsed', String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return (
    <aside
      className={cn(
        'relative flex flex-col h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] transition-all duration-300 z-30 select-none shadow-sm',
        isCollapsed ? 'w-[72px]' : 'w-[260px]',
      )}
    >
      {/* ── Brand / Header ── */}
      <div
        className={cn(
          'flex items-center h-16 border-b border-slate-100 dark:border-slate-800 transition-all',
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        {!isCollapsed ? (
          <>
            <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/logo-vichat-Photoroom.png"
                alt="ViChat Admin"
                className="w-10 h-10 object-contain shrink-0 transition-transform duration-200 hover:scale-105"
              />
              <div className="min-w-0">
                <div className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>ViChat</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                    Admin
                  </span>
                </div>
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate">
                  SuperAdmin Platform Panel
                </p>
              </div>
            </Link>

            <button
              onClick={toggleCollapse}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              title="Thu gọn sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </>
        ) : (
          /* Collapsed State: Large centered logo with hover expand action */
          <button
            onClick={toggleCollapse}
            className="relative group flex items-center justify-center w-12 h-12 rounded-2xl hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-all cursor-pointer"
            title="Nhấn để mở rộng thanh bên"
          >
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Admin"
              className="w-9 h-9 object-contain transition-transform duration-200 group-hover:scale-110"
            />
            {/* Hover overlay showing expand icon */}
            <div className="absolute inset-0 bg-violet-600 rounded-2xl flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md shadow-violet-600/30 scale-90 group-hover:scale-100">
              <PanelLeftOpen className="w-5 h-5" />
            </div>
          </button>
        )}
      </div>

      {/* ── Navigation Menu List ── */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-1">
            {!isCollapsed && (
              <h3 className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                {group.title}
              </h3>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/admin' && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 group',
                      isActive
                        ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white',
                      isCollapsed && 'justify-center px-0 py-2.5',
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-white'
                          : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200',
                      )}
                    />
                    {!isCollapsed && (
                      <span className="truncate flex-1">{item.label}</span>
                    )}
                    {!isCollapsed && item.badge && (
                      <span
                        className={cn(
                          'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300',
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ── Footer / Platform Status & Bottom Expand Toggle ── */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        {!isCollapsed ? (
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 text-xs">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Hệ thống ViChat Live
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Node API v1 · 2026 SaaS</p>
          </div>
        ) : (
          <button
            onClick={toggleCollapse}
            className="w-full flex items-center justify-center p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
            title="Mở rộng sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}

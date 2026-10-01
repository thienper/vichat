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
  X,
} from 'lucide-react';
import { useMobileNav } from '@/components/layout/MobileNavContext';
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
  const { isOpen, close } = useMobileNav();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      } else if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setIsCollapsed(true);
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

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  const renderNavList = (collapsed: boolean, onItemClick?: () => void) => (
    <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-3">
      {menuGroups.map((group, groupIdx) => (
        <div key={groupIdx} className="space-y-0.5">
          {group.title && (
            collapsed ? (
              <div className="my-2 mx-2 border-t border-slate-800/80" />
            ) : (
              <div className="px-3 pt-2 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {group.title}
              </div>
            )
          )}

          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <div key={item.href} className="relative group">
                <Link
                  href={item.href}
                  onClick={onItemClick}
                  className={cn(
                    'flex items-center gap-3 rounded-xl text-xs font-medium transition-all duration-150 no-underline mb-1 group relative',
                    collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5',
                    active
                      ? 'bg-primary text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100',
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0 transition-colors',
                      active
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-slate-200',
                    )}
                    strokeWidth={active ? 2.25 : 1.75}
                  />

                  {!collapsed && (
                    <span className="flex-1 truncate leading-snug">
                      {item.label}
                    </span>
                  )}

                  {!collapsed && item.badge !== undefined && (
                    <span
                      className={cn(
                        'ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center tracking-normal shadow-xs transition-colors',
                        active
                          ? 'bg-white text-primary font-bold'
                          : 'bg-violet-600 text-white font-bold',
                      )}
                    >
                      {item.badge}
                    </span>
                  )}

                  {collapsed && item.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center border-2 border-slate-950 bg-violet-600 text-white shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </Link>

                {/* Collapsed Tooltip */}
                {collapsed && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-xl">
                    {item.label}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* ── Mobile Navigation Drawer ── */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={close}
          />

          {/* Drawer content */}
          <aside className="relative w-[280px] bg-slate-950 border-r border-slate-800 text-slate-100 flex flex-col h-full z-10 shadow-2xl animate-in slide-in-from-left duration-200">
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0 bg-slate-950/80">
              <Link
                href="/admin"
                onClick={close}
                className="flex items-center gap-3 no-underline group min-w-0 overflow-hidden"
              >
                <img
                  src="/images/logo-vichat-Photoroom.png"
                  alt="ViChat SuperAdmin"
                  className="w-8 h-8 object-contain shrink-0 rounded-lg"
                />
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-100 tracking-normal truncate leading-tight">
                      ViChat
                    </span>
                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-violet-950 text-violet-300 border border-violet-800">
                      Admin
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400 mt-0.5 tracking-wider uppercase truncate">
                    Platform SuperAdmin
                  </span>
                </div>
              </Link>
              <button
                onClick={close}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav Links */}
            {renderNavList(false, close)}

            {/* Footer */}
            <div className="shrink-0 border-t border-slate-800/80 bg-slate-950/80 p-3">
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs text-slate-300 shadow-xs">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-semibold text-slate-200 text-xs">
                      Hệ thống ViChat Live
                    </span>
                  </div>
                  <span className="text-[9px] font-bold text-violet-400 bg-violet-950/60 px-1.5 py-0.5 rounded border border-violet-800/60">
                    PROD
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">SuperAdmin v1 · 2026 SaaS</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ── Desktop & Tablet Sidebar ── */}
      <aside
        className={cn(
          'hidden md:flex h-screen bg-slate-950 border-r border-slate-800/80 flex-col shrink-0 relative z-30 select-none transition-all duration-300 ease-in-out',
          isCollapsed ? 'w-[72px]' : 'w-[260px]',
        )}
      >
        {/* Header Logo & Collapse Toggle */}
        <div className="h-16 flex items-center justify-between px-3.5 border-b border-slate-800/80 shrink-0 bg-slate-950/80">
          <Link
            href="/admin"
            className="flex items-center gap-3 no-underline group min-w-0 overflow-hidden"
          >
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Admin Logo"
              className="w-8 h-8 object-contain shrink-0 rounded-lg"
            />
            {!isCollapsed && (
              <div className="flex flex-col min-w-0 transition-opacity duration-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-100 tracking-normal truncate leading-tight">
                    ViChat
                  </span>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-violet-950 text-violet-300 border border-violet-800">
                    Admin
                  </span>
                </div>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5 tracking-wider uppercase truncate">
                  Platform SuperAdmin
                </span>
              </div>
            )}
          </Link>

          {/* Toggle Button */}
          <button
            onClick={toggleCollapse}
            aria-label={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            title={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="h-8 w-8 shrink-0 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation List */}
        {renderNavList(isCollapsed)}

        {/* Footer Status Widget */}
        <div
          className={cn(
            'shrink-0 border-t border-slate-800/80 bg-slate-950/80',
            isCollapsed ? 'p-2' : 'p-3',
          )}
        >
          {!isCollapsed ? (
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs text-slate-300 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-semibold text-slate-200 text-xs">
                    Hệ thống ViChat Live
                  </span>
                </div>
                <span className="text-[9px] font-bold text-violet-400 bg-violet-950/60 px-1.5 py-0.5 rounded border border-violet-800/60">
                  PROD
                </span>
              </div>
              <p className="text-[10px] text-slate-400">SuperAdmin v1 · 2026 SaaS</p>
            </div>
          ) : (
            <button
              onClick={toggleCollapse}
              className="w-full flex items-center justify-center p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition cursor-pointer"
              title="Mở rộng thanh bên"
            >
              <div className="relative">
                <PanelLeftOpen className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

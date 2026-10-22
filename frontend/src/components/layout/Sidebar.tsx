'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Droplets,
  BookOpen,
  Tag,
  UserCog,
  CreditCard,
  Bot,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Clock,
  Timer,
  ListChecks,
  Lock,
  Sparkles,
  LifeBuoy,
  ShoppingBag,
  Award,
} from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';
import { OrderService } from '@/services/order.service';
import { getInboxSocket } from '@/lib/socket';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { cn } from '@/lib/utils';
import { usePackageFeatures } from '@/components/providers/PackageFeaturesProvider';
import { AuthService, UserProfile, USER_PROFILE_UPDATED_EVENT } from '@/services/auth.service';
import { isOrgOwner } from '@/lib/staff-performance';

interface MenuItem {
  icon: React.ElementType;
  label: string;
  href: string;
  badge?: number;
  featureKey?: string;
  permissionKey?: string;
  /** Chỉ chủ doanh nghiệp (orgadmin) thấy — manager/staff bị ẩn dù có quyền */
  ownerOnly?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const initialMenuGroups: MenuGroup[] = [
  {
    title: 'CHÍNH',
    items: [
      { icon: LayoutDashboard, label: 'Tổng quan', href: '/dashboard', featureKey: 'dashboard', permissionKey: 'dashboard' },
      { icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox', featureKey: 'inbox', permissionKey: 'inbox' },
      { icon: ShoppingBag, label: 'Đơn hàng', href: '/dashboard/orders', permissionKey: 'orders' },
      { icon: ListChecks, label: 'Nhắc việc', href: '/dashboard/reminders', featureKey: 'reminders', permissionKey: 'reminders' },
      { icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports', featureKey: 'analytics', permissionKey: 'reports' },
      { icon: LifeBuoy, label: 'Hỗ trợ & Ticket', href: '/dashboard/tickets', permissionKey: 'tickets' },
    ],
  },
  {
    title: 'QUẢN LÝ',
    items: [
      { icon: Users, label: 'Khách hàng', href: '/dashboard/customers', featureKey: 'customers', permissionKey: 'customers' },
      { icon: ClipboardList, label: 'Giao việc', href: '/dashboard/tasks', featureKey: 'taskAssignment', permissionKey: 'tasks' },
      { icon: Award, label: 'Hiệu suất nhân viên', href: '/dashboard/staff-performance', ownerOnly: true },
      { icon: Clock, label: 'Giờ hành chính', href: '/dashboard/settings/business-hours', featureKey: 'businessHours', permissionKey: 'business_hours' },
      { icon: Timer, label: 'SLA phản hồi', href: '/dashboard/settings/sla', featureKey: 'sla', permissionKey: 'sla' },
      { icon: Link2, label: 'Tài khoản kênh', href: '/dashboard/settings/channels', featureKey: 'channels', permissionKey: 'channels' },
      { icon: Trash2, label: 'Thùng rác', href: '/dashboard/trash', featureKey: 'trash', permissionKey: 'trash' },
    ],
  },
  {
    title: 'CÔNG CỤ',
    items: [
      { icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies', featureKey: 'quickReplies', permissionKey: 'quick_replies' },
      { icon: Package, label: 'Sản phẩm', href: '/dashboard/products', featureKey: 'products', permissionKey: 'products' },
      { icon: Droplets, label: 'Watermark', href: '/dashboard/watermark', featureKey: 'watermark', permissionKey: 'watermark' },
    ],
  },
  {
    title: 'HƯỚNG DẪN',
    items: [
      // Hướng dẫn — LUÔN hiển thị
      { icon: BookOpen, label: 'Hướng dẫn sử dụng', href: '/dashboard/guides', permissionKey: 'guides' },
      { icon: Tag, label: 'Nhãn', href: '/dashboard/tags', featureKey: 'tags', permissionKey: 'tags' },
    ],
  },
  {
    title: 'QUẢN TRỊ',
    items: [
      { icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff', featureKey: 'advancedStaff', permissionKey: 'staff' },
      // Gói của tôi — LUÔN hiển thị để user xem gói hiện tại & nâng cấp
      { icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment', permissionKey: 'payment' },
      { icon: Bot, label: 'Trợ lý AI', href: '/dashboard/settings/ai', featureKey: 'ai', permissionKey: 'ai' },
      { icon: Send, label: 'Gửi tin & Tự động', href: '/dashboard/broadcast', featureKey: 'broadcast', permissionKey: 'broadcast' },
      { icon: ShieldAlert, label: 'Chống khóa TK', href: '/dashboard/settings/anti-ban', featureKey: 'antiban', permissionKey: 'antiban' },
    ],
  },
];

/**
 * ============================================================================
 *  PACKAGE UPGRADE BANNER — hiện ở cuối sidebar khi user dùng gói hạn chế
 * ============================================================================
 *  Lấy thông tin từ PackageFeaturesContext → check quota hoặc package name
 *  để render banner phù hợp.
 * ============================================================================
 */
function PackageUpgradeBanner({ isCollapsed }: { isCollapsed: boolean }) {
  const { data, loading } = usePackageFeatures();
  if (loading || !data) return null;

  // Chỉ hiện banner nếu package id = 0 (chưa đăng ký) hoặc name chứa 'Chưa'
  const isUnregistered =
    data.package.id === 0 || /chưa đăng ký|free|none/i.test(data.package.name);

  if (!isUnregistered) return null;

  const link = (
    <Link
      href="/dashboard/settings/payment"
      className={cn(
        'flex items-center gap-2 rounded-xl text-xs font-semibold no-underline transition-all duration-200',
        isCollapsed
          ? 'justify-center p-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400'
          : 'px-3 py-2.5 bg-gradient-to-r from-amber-500/15 to-orange-500/15 hover:from-amber-500/25 hover:to-orange-500/25 text-amber-300 border border-amber-500/20',
      )}
    >
      <Sparkles className="w-4 h-4 shrink-0" />
      {!isCollapsed && <span className="truncate">Nâng cấp gói cước</span>}
    </Link>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">Nâng cấp gói cước</TooltipContent>
      </Tooltip>
    );
  }
  return link;
}

export default function Sidebar() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const { isOpen, setIsOpen, close } = useMobileNav();
  // Snapshot các feature flag 1 lần khi load xong (tránh re-render từng item khi
  // các flag khác thay đổi). Context sẽ không thay đổi trong session thường.
  const { loading: pkgLoading, openUpgradeModal, isEnabled } = usePackageFeatures();

  // Đọc collapse state
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      } else if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        // Trên tablet (< 1024px) mặc định thu gọn để giải phóng không gian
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
      let activeConvId: string | null = null;
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard/inbox')) {
        const params = new URLSearchParams(window.location.search);
        activeConvId = params.get('conversationId') || params.get('convId') || params.get('id');
      }
      const total = conversations.reduce((acc: number, conv: { id?: string; unreadCount?: number }) => {
        if (activeConvId && conv.id === activeConvId) return acc;
        return acc + (conv.unreadCount || 0);
      }, 0);
      setUnreadCount(total);
    } catch {
      // Suppress error
    }
  }, []);

  // Fetch số đơn hàng chờ tiếp nhận cho menu Đơn hàng
  const fetchPendingOrdersCount = useCallback(async () => {
    try {
      const stats = await OrderService.getOrderStats();
      const count = Number(stats?.pending ?? (stats as any)?.data?.pending ?? 0);
      setPendingOrdersCount(isNaN(count) ? 0 : count);
    } catch {
      // Suppress error
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    fetchPendingOrdersCount();
  }, [fetchUnreadCount, fetchPendingOrdersCount, pathname]);

  // Realtime: lắng nghe WebSocket & order_updated event để cập nhật badge tức thì
  useEffect(() => {
    const socket = getInboxSocket();

    const handleNewMessage = () => {
      // Đồng bộ chính xác số lượng unread từ server thay vì +1 mù quáng
      fetchUnreadCount();
    };

    const handleConversationUpdated = () => {
      // Đồng bộ lại từ server để đảm bảo chính xác khi user đã đọc tin nhắn
      fetchUnreadCount();
      fetchPendingOrdersCount();
    };

    const handleOrderEvent = () => {
      fetchPendingOrdersCount();
    };

    socket.on('new_message', handleNewMessage);
    socket.on('conversation_updated', handleConversationUpdated);
    socket.on('order_created', handleOrderEvent);
    socket.on('order_updated', handleOrderEvent);
    window.addEventListener('order_updated', handleOrderEvent);

    // Polling định kỳ 15s để badge đơn hàng luôn mới nhất
    const orderInterval = setInterval(fetchPendingOrdersCount, 15000);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('conversation_updated', handleConversationUpdated);
      socket.off('order_created', handleOrderEvent);
      socket.off('order_updated', handleOrderEvent);
      window.removeEventListener('order_updated', handleOrderEvent);
      clearInterval(orderInterval);
    };
  }, [fetchUnreadCount, fetchPendingOrdersCount]);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  /**
   * Kiểm tra item có bị "khoá" bởi package hay không.
   *   - Nếu item không có featureKey → false (luôn mở)
   *   - Nếu feature được bật → false
   *   - Nếu feature bị tắt → true
   */
  const isLocked = (item: MenuItem): boolean => {
    if (!item.featureKey) return false;
    // Khi đang load, hiển thị tất cả (giữ UX như cũ) để tránh flash trắng.
    if (pkgLoading) return false;
    return !isEnabled(item.featureKey);
  };

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => AuthService.getUser());

  useEffect(() => {
    const handleProfileUpdate = () => {
      setCurrentUser(AuthService.getUser());
    };
    window.addEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdate);
    window.addEventListener('storage', handleProfileUpdate);
    return () => {
      window.removeEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdate);
      window.removeEventListener('storage', handleProfileUpdate);
    };
  }, []);

  const hasPermission = useCallback((item: MenuItem): boolean => {
    if (item.ownerOnly) return isOrgOwner(currentUser);
    if (!item.permissionKey) return true;
    if (!currentUser) return true;
    const role = (currentUser.role || '').toLowerCase();
    if (role === 'orgadmin' || role === 'org_admin' || role === 'admin') return true;

    if (currentUser.effectivePermissions && Array.isArray(currentUser.effectivePermissions)) {
      return currentUser.effectivePermissions.includes(item.permissionKey);
    }
    if (currentUser.permissions && Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0) {
      return currentUser.permissions.includes(item.permissionKey);
    }
    if (role === 'manager') {
      return item.permissionKey !== 'payment';
    }
    const defaultStaff = [
      'inbox',
      'orders',
      'reminders',
      'tickets',
      'customers',
      'tasks',
      'quick_replies',
      'products',
      'watermark',
      'guides',
      'tags',
    ];
    return defaultStaff.includes(item.permissionKey);
  }, [currentUser]);

  /**
   * Lọc danh sách menu theo quyền của nhân viên/quản lý.
   * Nếu cả group không còn item nào được phép xem → ẩn toàn bộ group.
   */
  const visibleMenuGroups = useMemo(() => {
    return initialMenuGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => hasPermission(item)),
      }))
      .filter((group) => group.items.length > 0);
  }, [hasPermission]);

  const renderNavItems = (collapsed: boolean, onNavClick?: () => void) => (
    <nav
      data-lenis-prevent="true"
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-3"
    >
      {visibleMenuGroups.map((group, groupIdx) => (
        <div key={groupIdx} className="space-y-0.5">
          {group.title && (
            collapsed ? (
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
            const isOrders = item.href === '/dashboard/orders';
            const badgeCount = isInbox ? unreadCount : isOrders ? pendingOrdersCount : item.badge;
            const hasBadge = badgeCount !== undefined && badgeCount > 0;
            const locked = isLocked(item);

            const linkInner = (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={locked ? -1 : undefined}
                onClick={(e) => {
                  if (locked && item.featureKey) {
                    e.preventDefault();
                    openUpgradeModal(item.featureKey);
                  } else if (onNavClick) {
                    onNavClick();
                  }
                }}
                onKeyDown={(e) => {
                  if (locked && item.featureKey && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    openUpgradeModal(item.featureKey);
                  }
                }}
                className={cn(
                  'flex items-center gap-3 rounded-xl text-xs font-medium transition-all duration-150 no-underline mb-1 group relative',
                  collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5',
                  active
                    ? 'bg-primary text-white font-semibold shadow-xs'
                    : locked
                      ? 'text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/25'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100',
                  locked && !active && 'opacity-80',
                )}
                aria-disabled={locked ? 'true' : undefined}
                role={locked ? 'button' : undefined}
              >
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0 transition-colors',
                    active
                      ? 'text-white'
                      : locked
                        ? 'text-amber-400/80 group-hover:text-amber-300'
                        : 'text-slate-400 group-hover:text-slate-200'
                  )}
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {!collapsed && (
                  <span className="flex-1 truncate leading-snug flex items-center gap-1.5">
                    {item.label}
                    {locked && (
                      <Lock
                        className="w-3.5 h-3.5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform"
                        strokeWidth={2.5}
                      />
                    )}
                  </span>
                )}
                {/* Lock badge cho collapsed mode */}
                {collapsed && locked && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center border-2 border-slate-950 shadow-xs">
                    <Lock className="w-2 h-2" strokeWidth={3} />
                  </span>
                )}
                {hasBadge && (
                  collapsed ? (
                    <span
                      className={cn(
                        'absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center border-2 border-slate-950 shadow-xs',
                        isOrders
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-rose-500 text-white'
                      )}
                    >
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        'ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center tracking-normal shadow-xs transition-colors',
                        active
                          ? isOrders
                            ? 'bg-amber-400 text-slate-950 font-black shadow-sm ring-1 ring-amber-300'
                            : 'bg-white text-primary font-bold'
                          : isOrders
                            ? 'bg-amber-500 text-slate-950 font-black shadow-sm ring-2 ring-amber-400/40 animate-pulse'
                            : 'bg-rose-500 text-white font-bold'
                      )}
                      title={isOrders ? `${badgeCount} đơn chờ tiếp nhận` : undefined}
                    >
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )
                )}
              </Link>
            );

            // Tooltip cho collapsed mode HOẶC cho locked item (collapsed: hiện label;
            // expanded: hiện thông báo "Tính năng không có trong gói — Nâng cấp")
            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkInner}</TooltipTrigger>
                  <TooltipContent side="right">
                    {locked
                      ? `${item.label} — Tính năng không có trong gói. Nâng cấp để mở khoá.`
                      : item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }
            if (locked) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkInner}</TooltipTrigger>
                  <TooltipContent side="right">
                    Tính năng này không có trong gói cước hiện tại.
                    <Link
                      href="/dashboard/settings/payment"
                      className="block mt-1 text-amber-300 hover:underline font-semibold"
                    >
                      Nâng cấp gói →
                    </Link>
                  </TooltipContent>
                </Tooltip>
              );
            }
            return linkInner;
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* ── Mobile Navigation Drawer (Sheet) ── */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="left"
          className="w-[280px] p-0 bg-slate-950 border-r border-slate-800 text-slate-100 flex flex-col h-full overflow-hidden"
          showCloseButton={true}
        >
          <SheetTitle className="sr-only">Menu điều hướng ViChat</SheetTitle>
          <div className="h-14 sm:h-16 flex items-center px-4 border-b border-slate-800/80 shrink-0 bg-slate-950/80">
            <Link
              href="/dashboard"
              onClick={close}
              className="flex items-center gap-3 no-underline group min-w-0 overflow-hidden"
            >
              <img
                src="/images/logo-vichat-Photoroom.png"
                alt="ViChat Logo"
                className="w-8 h-8 object-contain shrink-0 rounded-lg"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold text-slate-100 tracking-normal truncate leading-tight">
                  ViChat
                </span>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5 tracking-wider uppercase truncate">
                  Omnichannel AI
                </span>
              </div>
            </Link>
          </div>

          {renderNavItems(false, close)}

          <div className="shrink-0 border-t border-slate-800/80 bg-slate-950/80 p-3">
            <PackageUpgradeBanner isCollapsed={false} />
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Desktop & Tablet Sidebar ── */}
      <aside
        className={cn(
          'hidden md:flex h-[calc(100vh-var(--banner-top-offset,0px))] bg-slate-950 border-r border-slate-800/80 flex-col shrink-0 relative z-50 select-none transition-all duration-300 ease-in-out',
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
        {renderNavItems(isCollapsed)}

        {/* Footer — Upgrade banner (chỉ hiện nếu tenant chưa đăng ký gói nào) */}
        <div className={cn('shrink-0 border-t border-slate-800/80 bg-slate-950/80', isCollapsed ? 'p-2' : 'p-3')}>
          <PackageUpgradeBanner isCollapsed={isCollapsed} />
        </div>
      </aside>
    </>
  );
}

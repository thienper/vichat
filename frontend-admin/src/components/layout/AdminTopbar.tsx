'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Sun,
  Moon,
  RefreshCw,
  User,
  LogOut,
  ChevronDown,
  Menu,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import toast from 'react-hot-toast';

interface AdminTopbarProps {
  title?: string;
  subtitle?: string;
}

const ROUTE_TITLE_MAP: Record<string, { title: string; subtitle: string }> = {
  '/admin': { title: 'Tổng quan hệ thống', subtitle: 'Bảng điều hành SuperAdmin ViChat' },
  '/admin/reports': { title: 'Báo cáo nền tảng', subtitle: 'Số liệu tăng trưởng và phân tích đa chiều toàn sàn' },
  '/admin/tenants': { title: 'Doanh nghiệp (Tenants)', subtitle: 'Quản lý danh sách đối tác doanh nghiệp và gói cước' },
  '/admin/billing': { title: 'Gói & Thanh toán', subtitle: 'Thiết lập bảng giá dịch vụ SaaS và lịch sử giao dịch' },
  '/admin/accounts': { title: 'Tài khoản người dùng', subtitle: 'Quản lý tài khoản quản trị và phân quyền hệ thống' },
  '/admin/banners': { title: 'Banner quảng cáo', subtitle: 'Điều phối banner và popup khuyến mãi theo thời gian thực' },
  '/admin/blogs': { title: 'Quản lý Blog', subtitle: 'Đăng bài viết và cổng tin tức truyền thông' },
  '/admin/demo-bookings': { title: 'Đặt lịch demo', subtitle: 'Tiếp nhận khách hàng đăng ký trải nghiệm giải pháp' },
  '/admin/email-campaigns': { title: 'Chiến dịch Email', subtitle: 'Gửi email marketing và thông báo định kỳ' },
  '/admin/notifications': { title: 'Thông báo hệ thống', subtitle: 'Phát cảnh báo khẩn cấp tới người dùng toàn sàn' },
  '/admin/ai': { title: 'Quản lý AI Platform', subtitle: 'Kho mẫu ngữ cảnh chuẩn và kịch bản tư vấn tự động' },
  '/admin/system': { title: 'Cấu hình hệ thống', subtitle: 'Giám sát sức khỏe máy chủ, database và thông số toàn cục' },
  '/admin/audit-logs': { title: 'Lịch sử thao tác', subtitle: 'Nhật ký kiểm toán hoạt động của đội ngũ SuperAdmin' },
  '/admin/tickets': { title: 'Tickets hỗ trợ', subtitle: 'Trung tâm tiếp nhận và xử lý sự cố kỹ thuật' },
  '/admin/profile': { title: 'Hồ sơ cá nhân', subtitle: 'Thông tin tài khoản SuperAdmin' },
};

export default function AdminTopbar({
  title,
  subtitle,
}: AdminTopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggle } = useMobileNav();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const routeMeta = useMemo(() => {
    if (!pathname) return null;
    if (ROUTE_TITLE_MAP[pathname]) return ROUTE_TITLE_MAP[pathname];
    const matched = Object.entries(ROUTE_TITLE_MAP).find(
      ([path]) => path !== '/admin' && pathname.startsWith(path),
    );
    return matched ? matched[1] : null;
  }, [pathname]);

  const displayTitle = title || routeMeta?.title || 'Tổng quan hệ thống';
  const displaySubtitle = subtitle || routeMeta?.subtitle;
  const [isDark, setIsDark] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    displayName: string;
    email: string;
    role: string;
    avatarUrl?: string;
  } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('admin_theme');
    const isDarkMode = savedTheme === 'dark';
    setIsDark(isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const loadUser = () => {
      const user = AdminApiService.getCurrentUser();
      if (user) {
        setCurrentUser(user);
      }
    };
    loadUser();

    window.addEventListener('vichat_admin_user_updated', loadUser);
    return () => {
      window.removeEventListener('vichat_admin_user_updated', loadUser);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('admin_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('admin_theme', 'light');
    }
  };

  const handleLogout = () => {
    AdminApiService.clearSession();
    toast.success('Đã đăng xuất tài khoản quản trị');
    router.replace('/login');
  };

  const initialLetter = (currentUser?.displayName || 'A').charAt(0).toUpperCase();

  return (
    <header className="h-14 sm:h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-3 sm:px-6 shrink-0 sticky top-0 z-20 select-none transition-colors duration-200">
      {/* ── Left Title with Mobile Menu Drawer Trigger ── */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <button
          onClick={toggle}
          aria-label="Mở menu điều hướng"
          className="md:hidden h-8 w-8 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-normal truncate max-w-[180px] sm:max-w-none">
            {displayTitle}
          </h1>
          {displaySubtitle && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-sm hidden sm:block">
              {displaySubtitle}
            </p>
          )}
        </div>
      </div>

      {/* ── Right Actions ── */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Search Bar (Desktop) */}

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
          title={isDark ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* Refresh Button */}
        <button
          onClick={() => window.location.reload()}
          className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
          title="Tải lại dữ liệu"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* ── User Profile Pill Button ── */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="h-8 sm:h-9 pl-1 pr-1.5 sm:pr-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 sm:gap-2 ml-0.5 sm:ml-1 cursor-pointer transition-all"
          >
            <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-[11px] sm:text-xs font-bold shadow-xs overflow-hidden shrink-0">
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                initialLetter
              )}
            </div>
            <div className="hidden sm:flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {currentUser?.displayName || 'SuperAdmin'}
              </span>
              <span className="text-[9px] font-bold text-primary dark:text-primary-300 uppercase tracking-wider">
                SUPERADMIN
              </span>
            </div>
            <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400 shrink-0" />
          </button>

          {/* Profile Dropdown Menu */}
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 mb-1 border border-slate-100 dark:border-slate-800/80">
                <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {currentUser?.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    initialLetter
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser?.displayName || 'SuperAdmin'}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate">
                    {currentUser?.email || 'superadmin@vichat.vn'}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/admin/profile');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Hồ sơ cá nhân</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/admin/system');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Cấu hình SuperAdmin</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Sun,
  Moon,
  RotateCcw,
  Search,
  User,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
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
    // Default theme is Light unless explicitly set to 'dark'
    const savedTheme = localStorage.getItem('admin_theme');
    const isDarkMode = savedTheme === 'dark';
    setIsDark(isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Load current admin user and listen for updates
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

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20 transition-colors">
      {/* ── Left Title ── */}
      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          {displayTitle}
        </h1>
        {displaySubtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {displaySubtitle}
          </p>
        )}
      </div>

      {/* ── Right Actions ── */}
      <div className="flex items-center gap-3">
        {/* Search Bar */}
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm kiếm doanh nghiệp, user..."
            className="pl-9 pr-4 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-transparent focus:border-violet-500 dark:focus:border-violet-500 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none w-56 transition-all"
          />
        </div>

        {/* Refresh Button */}
        <button
          onClick={() => window.location.reload()}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Tải lại dữ liệu"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isDark ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* ── Admin User Profile ── */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm overflow-hidden shrink-0">
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                currentUser?.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'A'
              )}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                {currentUser?.displayName || 'SuperAdmin'}
              </div>
              <div className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                FOUNDER / DEV
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {/* Profile Dropdown Menu */}
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {currentUser?.displayName || 'Super Admin'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {currentUser?.email || 'superadmin@vichat.vn'}
                </p>
              </div>

              <div className="p-1">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/admin/profile');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <User className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Thông tin cá nhân
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/admin/system');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  Cấu hình SuperAdmin
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  Đăng xuất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

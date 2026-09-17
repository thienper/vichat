'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Settings, RefreshCw, ChevronDown,
  LogOut, Menu, UserCircle, Smartphone,
} from 'lucide-react';
import {
  AuthService,
  USER_PROFILE_UPDATED_EVENT,
  type UserProfile as AuthUserProfile,
} from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import NotificationBell from './NotificationBell';
import NotificationSettingsModal from './NotificationSettingsModal';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface TopbarProps {
  title: string;
}

interface TopbarUserProfile {
  displayName?: string;
  role?: string;
  email?: string;
  tenantName?: string;
  avatarUrl?: string | null;
}

function toTopbarUserProfile(profile: AuthUserProfile): TopbarUserProfile {
  return {
    displayName: profile.displayName || 'Chủ shop PRO',
    role: (profile.role || 'ORGADMIN').toUpperCase(),
    email: profile.email,
    tenantName: profile.tenantName,
    avatarUrl: profile.avatarUrl,
  };
}

export default function Topbar({ title }: TopbarProps) {
  const router = useRouter();
  const { toggle } = useMobileNav();
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [user, setUser] = useState<TopbarUserProfile>({
    displayName: 'Chủ shop PRO',
    role: 'ORGADMIN',
  });

  // Đồng bộ profile sau khi cập nhật trong tab hiện tại và giữa các tab.
  useEffect(() => {
    const syncUser = (profile?: AuthUserProfile | null): void => {
      const currentProfile = profile || AuthService.getUser();
      if (currentProfile) {
        setUser(toTopbarUserProfile(currentProfile));
      }
    };

    const handleProfileUpdated = (event: Event): void => {
      syncUser((event as CustomEvent<AuthUserProfile>).detail);
    };

    const handleStorage = (event: StorageEvent): void => {
      if (event.key === 'user' && event.storageArea === localStorage) {
        syncUser();
      }
    };

    queueMicrotask(() => syncUser());
    window.addEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdated);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(USER_PROFILE_UPDATED_EVENT, handleProfileUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleLogout = () => {
    AuthService.logout();
  };

  const initialLetter = (user.displayName || 'C').charAt(0).toUpperCase();

  return (
    <header className="h-14 sm:h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-3 sm:px-6 shrink-0 relative z-40 select-none transition-colors duration-200">
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Mobile Hamburger Drawer Trigger */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label="Mở menu điều hướng"
          className="md:hidden h-8 w-8 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <h1 className="text-sm sm:text-base font-bold font-heading text-slate-900 dark:text-slate-100 tracking-normal truncate max-w-[150px] sm:max-w-none">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Dark/Light Theme Toggle */}
        <ThemeToggle />

        {/* Realtime Notification Bell */}
        <NotificationBell />

        {/* Settings Button (Desktop/Tablet) */}
        <Button
          variant="outline"
          size="icon"
          className="hidden sm:inline-flex h-9 w-9 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Cài đặt"
          onClick={() => router.push('/dashboard/settings/channels')}
        >
          <Settings className="h-4 w-4" />
        </Button>

        {/* Refresh Button (Desktop/Tablet) */}
        <Button
          variant="outline"
          size="icon"
          className="hidden sm:inline-flex h-9 w-9 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="Làm mới"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>

        {/* User profile Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-8 sm:h-9 pl-1 pr-1.5 sm:pr-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 sm:gap-2 ml-0.5 sm:ml-1 cursor-pointer transition-all"
            >
              <Avatar className="h-6 w-6 sm:h-7 sm:h-7">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.displayName || 'Ảnh đại diện'} />}
                <AvatarFallback className="bg-primary text-white text-[11px] sm:text-xs font-bold font-heading">
                  {initialLetter}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {user.displayName}
                </span>
                <span className="text-[9px] font-bold text-primary dark:text-primary-300 uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
              <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400 shrink-0" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56 p-1.5">
            <div className="flex items-center gap-2.5 p-2 rounded-md bg-muted/50 mb-1">
              <Avatar className="h-8 w-8">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.displayName || 'Ảnh đại diện'} />}
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                  {initialLetter}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-foreground truncate">
                  {user.displayName}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase">
                  {user.role}
                </span>
              </div>
            </div>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => router.push('/dashboard/profile')}
              className="cursor-pointer gap-2 text-xs py-2"
            >
              <UserCircle className="h-4 w-4 text-muted-foreground" />
              <span>Thông tin cá nhân</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => setIsNotificationSettingsOpen(true)}
              className="cursor-pointer gap-2 text-xs py-2"
            >
              <Bell className="h-4 w-4 text-muted-foreground" />
              <span>Cài đặt thông báo</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => router.push('/dashboard/install')}
              className="cursor-pointer gap-2 text-xs py-2 text-primary font-medium focus:text-primary focus:bg-primary/10"
            >
              <Smartphone className="h-4 w-4 text-primary" />
              <span>Tải ứng dụng</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => router.push('/dashboard/settings/channels')}
              className="sm:hidden cursor-pointer gap-2 text-xs py-2"
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
              <span>Cài đặt kênh</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => window.location.reload()}
              className="sm:hidden cursor-pointer gap-2 text-xs py-2"
            >
              <RefreshCw className="h-4 w-4 text-muted-foreground" />
              <span>Làm mới dữ liệu</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="sm:hidden" />

            <DropdownMenuItem
              onClick={handleLogout}
              className="cursor-pointer gap-2 text-xs py-2 text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Popup Cài đặt Âm thanh & Thông báo */}
      <NotificationSettingsModal
        open={isNotificationSettingsOpen}
        onOpenChange={setIsNotificationSettingsOpen}
      />
    </header>
  );
}

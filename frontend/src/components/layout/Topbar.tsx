'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Settings, RefreshCw, ChevronDown,
  Shield, LogOut,
} from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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

interface UserProfile {
  displayName?: string;
  role?: string;
  email?: string;
  tenantName?: string;
}

export default function Topbar({ title }: TopbarProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile>({
    displayName: 'Chủ shop PRO',
    role: 'ORGADMIN',
  });

  // Load real logged-in user profile from localStorage
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUser({
          displayName: parsed.displayName || parsed.name || 'Chủ shop PRO',
          role: (parsed.role || 'ORGADMIN').toUpperCase(),
          email: parsed.email,
          tenantName: parsed.tenantName,
        });
      }
    } catch (e) {
      console.error('Failed to parse user profile', e);
    }
  }, []);

  const handleLogout = () => {
    AuthService.logout();
  };

  const initialLetter = (user.displayName || 'C').charAt(0).toUpperCase();

  return (
    <header className="h-16 bg-card/80 backdrop-blur-md border-b border-border flex items-center justify-between px-6 shrink-0 relative z-40 select-none transition-colors duration-200">
      <div className="flex items-center gap-4">
        <h1 className="text-base font-semibold text-foreground tracking-tight">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Dark/Light Theme Toggle */}
        <ThemeToggle />

        {/* Quick action buttons */}
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-lg"
          title="Thông báo"
        >
          <Bell className="h-4 w-4 text-muted-foreground" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-lg"
          title="Cài đặt"
          onClick={() => router.push('/dashboard/settings/channels')}
        >
          <Settings className="h-4 w-4 text-muted-foreground" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-lg"
          title="Làm mới"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4 text-muted-foreground" />
        </Button>

        {/* User profile Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-9 pl-1 pr-2.5 rounded-full border border-border bg-card hover:bg-accent flex items-center gap-2 ml-1"
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                  {initialLetter}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
                <span className="text-xs font-semibold text-foreground truncate">
                  {user.displayName}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56 p-1.5">
            <div className="flex items-center gap-2.5 p-2 rounded-md bg-muted/50 mb-1">
              <Avatar className="h-8 w-8">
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
              onClick={() => router.push('/dashboard/settings/staff')}
              className="cursor-pointer gap-2 text-xs py-2"
            >
              <Shield className="h-4 w-4 text-muted-foreground" />
              <span>Đổi mật khẩu</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => router.push('/dashboard/broadcast')}
              className="cursor-pointer gap-2 text-xs py-2"
            >
              <Bell className="h-4 w-4 text-muted-foreground" />
              <span>Cài đặt thông báo</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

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
    </header>
  );
}

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Settings, RefreshCw, ChevronDown, ChevronUp,
  Shield, LogOut,
} from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';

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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile>({
    displayName: 'Chủ shop PRO',
    role: 'ORGADMIN',
  });

  const menuRef = useRef<HTMLDivElement>(null);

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

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    AuthService.logout();
  };

  const initialLetter = (user.displayName || 'C').charAt(0).toUpperCase();

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 relative z-40 select-none transition-colors duration-200">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Dark/Light Theme Toggle */}
        <ThemeToggle />

        {/* Quick action buttons */}
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Thông báo"
        >
          <Bell className="w-4 h-4" />
        </button>

        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Cài đặt"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={() => window.location.reload()}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Làm mới"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* User profile Pill & Dropdown */}
        <div className="relative ml-2" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className={`flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border transition-all cursor-pointer ${
              userMenuOpen
                ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-xs shrink-0">
              {initialLetter}
            </div>
            <div className="flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate">
                {user.displayName}
              </span>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            {userMenuOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          {/* User Profile Popup Menu */}
          {userMenuOpen && (
            <div className="absolute right-0 top-12 w-[240px] bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
              {/* Header profile card in popup */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 mb-2 border border-slate-100 dark:border-slate-700">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-sm font-black shadow-xs shrink-0">
                  {initialLetter}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/settings/staff');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Đổi mật khẩu</span>
                </button>

                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/broadcast');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Cài đặt thông báo</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-600 dark:text-rose-400" />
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

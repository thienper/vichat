'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Settings, RefreshCw, ChevronDown, ChevronUp,
  Shield, KeyRound, LogOut, User as UserIcon, Building2,
} from 'lucide-react';
import { AuthService } from '@/services/auth.service';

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
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 relative z-40 select-none">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-bold text-slate-800 tracking-tight">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Quick action buttons */}
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-primary-500 hover:border-primary-300 transition-all cursor-pointer shadow-2xs"
          title="Thông báo"
        >
          <Bell className="w-[18px] h-[18px]" />
        </button>

        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-primary-500 hover:border-primary-300 transition-all cursor-pointer shadow-2xs"
          title="Cài đặt"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>

        <button
          onClick={() => window.location.reload()}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-primary-500 hover:border-primary-300 transition-all cursor-pointer shadow-2xs"
          title="Làm mới"
        >
          <RefreshCw className="w-[18px] h-[18px]" />
        </button>

        {/* User profile Pill & Dropdown (Image 2 style) */}
        <div className="relative ml-2" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className={`flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border transition-all cursor-pointer ${
              userMenuOpen
                ? 'border-primary-400 bg-primary-50/70 shadow-sm'
                : 'border-blue-200/80 bg-white hover:bg-blue-50/50 hover:border-primary-300'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white text-xs font-extrabold shadow-sm shrink-0">
              {initialLetter}
            </div>
            <div className="flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
              <span className="text-xs font-bold text-slate-800 truncate">
                {user.displayName}
              </span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            {userMenuOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-primary-500 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          {/* User Profile Popup Menu (Image 2) */}
          {userMenuOpen && (
            <div className="absolute right-0 top-12 w-[240px] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
              {/* Header profile card in popup */}
              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50/80 mb-2 border border-slate-100">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white text-base font-extrabold shadow-sm shrink-0">
                  {initialLetter}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-slate-800 truncate">
                    {user.displayName}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-0.5 pt-1 border-t border-slate-100">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/settings/staff');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 transition cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-slate-500" />
                  <span>Đổi mật khẩu</span>
                </button>

                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/broadcast');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 transition cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-slate-500" />
                  <span>Cài đặt thông báo</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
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

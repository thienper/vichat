'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Lock, Mail, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import toast, { Toaster } from 'react-hot-toast';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('superadmin@vichat.vn');
  const [password, setPassword] = useState('superadmin123@');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Vui lòng nhập đầy đủ Email và Mật khẩu');
      return;
    }

    setLoading(true);
    try {
      const res = await AdminApiService.post<{
        accessToken: string;
        user: {
          id: string;
          email: string;
          displayName: string;
          role: string;
          avatarUrl?: string;
        };
      }>('/admin/auth/login', { email, password });

      AdminApiService.setSession(res.accessToken, res.user);
      toast.success(`Chào mừng SuperAdmin ${res.user.displayName || ''}!`);
      router.replace('/admin');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#090D16] text-white p-4 relative overflow-hidden font-sans">
      <Toaster position="top-right" />

      {/* ── Background Glow Orbs ── */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* ── Login Box ── */}
      <div className="relative w-full max-w-md p-8 md:p-10 rounded-3xl bg-[#0F172A]/90 border border-slate-800 shadow-2xl backdrop-blur-xl z-10 space-y-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 shadow-lg shadow-purple-600/20 p-2 mb-2">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat SuperAdmin"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex items-center justify-center gap-2">

            <h1 className="text-2xl font-black tracking-tight text-white">
              ViChat
            </h1>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-violet-950 text-violet-300 border border-violet-700">
              SuperAdmin
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Cổng điều hành & quản trị cấp cao dành cho Nhà sáng lập và Đội ngũ phát triển
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Email Quản trị viên</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@vichat.vn"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-violet-500 focus:bg-slate-900 text-sm text-white placeholder-slate-500 outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-violet-500 focus:bg-slate-900 text-sm text-white placeholder-slate-500 outline-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.99] text-white text-sm font-bold shadow-lg shadow-violet-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác thực bảo mật...</span>
              </>
            ) : (
              <>
                <span>Đăng nhập Bảng Quản Trị</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Demo hints */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 text-violet-400 font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tài khoản SuperAdmin Khởi tạo:</span>
          </div>
          <div className="flex justify-between">
            <span>Email: <code className="text-slate-200">superadmin@vichat.vn</code></span>
            <span>Mật khẩu: <code className="text-slate-200">superadmin123@</code></span>
          </div>
        </div>
      </div>
    </div>
  );
}

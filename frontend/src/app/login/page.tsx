'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Building2, User, Phone, KeyRound, CheckCircle2,
  ShieldCheck, MessageSquare, Bot, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AuthUnifiedPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mode: 'login' | 'register' | 'otp'
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>(initialMode);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register extra fields
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (AuthService.isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [router]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Register (Send OTP)
  const handleSendRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setDevOtp('');
    setLoading(true);

    try {
      const res = await AuthService.sendRegisterOtp({
        email,
        password,
        fullName,
        companyName,
        phone,
      });
      setMode('otp');
      setInfoMsg(res.message || `Mã OTP đã được gửi tới ${email}`);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gửi mã OTP thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.verifyOtp(email, otp);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Xác thực OTP thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setErrorMsg('');
    setDevOtp('');
    setLoading(true);
    try {
      const res = await AuthService.sendRegisterOtp({
        email,
        password,
        fullName,
        companyName,
        phone,
      });
      setInfoMsg(res.message || `Mã OTP mới đã được gửi tới ${email}`);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gửi lại OTP thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col justify-between selection:bg-blue-600 selection:text-white transition-colors duration-200">
      {/* Top Header */}
      <header className="px-6 py-4 max-w-7xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 no-underline">
          <img
            src="/images/logo-vichat-Photoroom.png"
            alt="VieChat Logo"
            className="w-7 h-7 object-contain rounded-lg"
          />
          <span className="font-bold text-sm text-slate-900 dark:text-slate-100 tracking-tight">
            VieChat
          </span>
        </Link>

        <ThemeToggle />
      </header>

      {/* Main Centered Floating Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-[820px] w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left Side: Illustrative Artwork with Brand Cyan/Blue Colors */}
          <div className="md:col-span-5 bg-sky-50/50 dark:bg-slate-800/40 p-8 flex flex-col justify-between items-center text-center border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-slate-800 relative">
            {/* Visual Vector Artwork matching Cyan-Blue Brand */}
            <div className="my-auto space-y-6 w-full max-w-[240px]">
              <div className="relative mx-auto w-full aspect-square flex items-center justify-center">
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* Left Box: Chat Channels */}
                  <div className="absolute left-0 top-1/4 w-24 p-2.5 rounded-xl border-2 border-slate-800 dark:border-slate-300 bg-white dark:bg-slate-900 shadow-sm space-y-1 transform -rotate-3">
                    <div className="w-4 h-4 rounded-md bg-sky-500 text-white flex items-center justify-center text-[9px] font-bold">
                      Z
                    </div>
                    <div className="h-1.5 w-12 bg-slate-200 dark:bg-slate-700 rounded-full" />
                    <div className="h-1.5 w-8 bg-slate-200 dark:bg-slate-700 rounded-full" />
                  </div>

                  {/* Connector Arrow */}
                  <div className="absolute inset-x-14 top-1/3 flex items-center justify-center">
                    <svg className="w-16 h-8 text-sky-500 dark:text-sky-400" viewBox="0 0 60 20" fill="none">
                      <path
                        d="M 5 10 Q 30 0, 50 10"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        fill="none"
                      />
                      <polygon points="50,6 56,10 50,14" fill="currentColor" />
                    </svg>
                  </div>

                  {/* Right Box: AI Co-pilot & Orders (Cyan-Blue Brand) */}
                  <div className="absolute right-0 top-1/4 w-28 p-2.5 rounded-xl border-2 border-slate-800 dark:border-slate-300 bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold shadow-sm space-y-1 transform rotate-2">
                    <div className="flex items-center justify-between">
                      <div className="w-4 h-4 rounded-md bg-white/20 text-white flex items-center justify-center text-[9px]">
                        AI
                      </div>
                      <span className="text-[9px] font-mono">Chốt đơn</span>
                    </div>
                    <div className="h-1.5 w-16 bg-white/30 rounded-full" />
                    <div className="h-1.5 w-10 bg-white/30 rounded-full" />
                  </div>
                </div>
              </div>

              {/* Tagline */}
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-sans">
                  Bán hàng đa kênh. <br />
                  <span className="text-sky-600 dark:text-sky-400">Đột phá cùng VieChat.</span>
                </p>
              </div>
            </div>

            {/* Bottom mini status */}
            <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 pt-2">
              Omnichannel AI CRM
            </div>
          </div>

          {/* Right Side: Auth Form Container */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5 bg-white dark:bg-slate-900">
            <div>
              {/* Header Title */}
              <div className="space-y-1 text-left">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {mode === 'login' && 'Chào mừng trở lại'}
                  {mode === 'register' && 'Đăng ký dùng thử'}
                  {mode === 'otp' && 'Xác thực OTP'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'login' && 'Hộp thư hội thoại Zalo, Facebook & Trợ lý AI.'}
                  {mode === 'register' && 'Trải nghiệm đầy đủ 100% tính năng PRO trong 30 ngày.'}
                  {mode === 'otp' && `Nhập mã 6 chữ số đã được gửi tới ${email}`}
                </p>
              </div>

              {/* Toggle Tab Bar: Log in / Register */}
              {mode !== 'otp' && (
                <div className="mt-4 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1 border border-slate-200/80 dark:border-slate-700/80">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      mode === 'login'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Đăng nhập
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      mode === 'register'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Đăng ký
                  </button>
                </div>
              )}
            </div>

            {/* Error Message Alert */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {/* Info Message Alert */}
            {infoMsg && (
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-medium">
                {infoMsg}
              </div>
            )}

            {/* ================= MODE 1: LOGIN ================= */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div className="space-y-1">
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email đăng nhập"
                    className="h-10 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                  />
                </div>

                <div className="space-y-1 relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu (≥ 6 ký tự)"
                    className="h-10 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 pr-10"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Primary Cyan-Blue Brand Button */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-xs h-10 shadow-md shadow-blue-600/20 gap-2 mt-1"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                </Button>

                <div className="text-center pt-1">
                  <Link
                    href="/forgot-password"
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium"
                  >
                    Quên mật khẩu?
                  </Link>
                </div>
              </form>
            )}

            {/* ================= MODE 2: REGISTER ================= */}
            {mode === 'register' && (
              <form onSubmit={handleSendRegisterOtp} className="space-y-2.5">
                <Input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Tên doanh nghiệp / Cửa hàng"
                  className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                />

                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Họ và tên"
                    className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                  />
                  <Input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại"
                    className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                  />
                </div>

                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email đăng nhập"
                  className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                />

                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu (≥ 6 ký tự)"
                    className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 pr-10"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-xs h-10 shadow-md shadow-blue-600/20 gap-2 mt-1"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Đang gửi mã...' : 'Nhận mã OTP xác thực'}</span>
                </Button>
              </form>
            )}

            {/* ================= MODE 3: OTP ================= */}
            {mode === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nhập mã 6 chữ số"
                  className="h-11 text-sm font-bold tracking-widest text-center rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                />

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-xs h-10 shadow-md shadow-blue-600/20 gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Đang xác thực...' : 'Hoàn tất đăng ký'}</span>
                </Button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    ← Đổi thông tin
                  </button>
                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={loading}
                    className="font-bold text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    Gửi lại mã OTP
                  </button>
                </div>
              </form>
            )}

            {/* Footer Pricing & Policy Guarantee */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400 dark:text-slate-500 text-center font-mono">
              Gói dùng thử: 30 ngày đầy đủ tính năng PRO. Không cần thẻ.
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="px-6 py-4 max-w-7xl mx-auto w-full text-center text-xs text-slate-400 font-mono">
        © 2026 VieChat SaaS Platform. All rights reserved.
      </footer>
    </div>
  );
}

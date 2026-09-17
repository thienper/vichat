'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Building2, User, Phone, KeyRound, CheckCircle2,
  ShieldCheck, ArrowLeft, Check, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

function AuthFormInner() {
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
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam === 'blocked') {
      AuthService.clearSession();
      setErrorMsg('Tài khoản của bạn đã bị vô hiệu hóa bởi Quản trị viên hệ thống. Vui lòng liên hệ để được hỗ trợ.');
      return;
    }

    if (errorParam === 'expired') {
      AuthService.clearSession();
      setInfoMsg('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      return;
    }

    if (AuthService.isAuthenticated() && !errorParam) {
      AuthService.validateSession().then((profile) => {
        if (profile) {
          router.replace('/dashboard');
        }
      });
    }
  }, [router, searchParams]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.login(email, password);
      router.push('/dashboard');
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Register (Send OTP)
  const handleSendRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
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
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error?.message || 'Gửi mã OTP thất bại. Vui lòng thử lại.');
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
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error?.message || 'Xác thực OTP thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setErrorMsg('');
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
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error?.message || 'Gửi lại OTP thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[480px] sm:max-w-[500px] w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-[28px] border border-white/80 dark:border-slate-800/90 shadow-2xl shadow-purple-950/15 p-7 sm:p-9 space-y-6 transition-all duration-300">
      
      {/* Header Title & Subtitle */}
      <div className="space-y-1.5 text-center">
        <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-slate-900 dark:text-white">
          {mode === 'login' && 'Chào mừng trở lại'}
          {mode === 'register' && 'Bắt đầu dùng thử PRO'}
          {mode === 'otp' && 'Xác thực tài khoản'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {mode === 'login' && 'Đăng nhập để quản lý hội thoại đa kênh và Trợ lý AI.'}
          {mode === 'register' && '30 ngày trải nghiệm miễn phí · Không cần thẻ tín dụng.'}
          {mode === 'otp' && `Nhập mã xác thực 6 chữ số đã gửi tới ${email}`}
        </p>
      </div>

      {/* Clean Segmented Tab Switcher */}
      {mode !== 'otp' && (
        <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-950/90 flex items-center gap-1 border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-900/60 border border-transparent font-medium'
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
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-900/60 border border-transparent font-medium'
            }`}
          >
            Đăng ký tài khoản
          </button>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2 animate-in fade-in">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Info Alert */}
      {infoMsg && (
        <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 text-xs font-medium flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* ================= MODE 1: LOGIN ================= */}
      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Email đăng nhập</Label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="h-11 pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline font-medium transition-colors"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu của bạn"
                className="h-11 pl-10 pr-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-primary focus:ring-primary/20 accent-primary cursor-pointer"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>
            <span className="text-[11px] text-slate-400">Bảo mật SSL 256-bit</span>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs sm:text-sm h-11 shadow-md shadow-primary/25 gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
            <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập vào hệ thống'}</span>
          </Button>
        </form>
      )}

      {/* ================= MODE 2: REGISTER ================= */}
      {mode === 'register' && (
        <form onSubmit={handleSendRegisterOtp} className="space-y-3.5">
          <div className="space-y-1">
            <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Tên doanh nghiệp / Cửa hàng</Label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Công ty TNHH / Shop Thời Trang..."
                className="h-10 pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Họ và tên</Label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="h-10 pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Số điện thoại</Label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0987 654 321"
                  className="h-10 pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Email nhận mã kích hoạt</Label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="h-10 pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu</Label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="h-10 pl-10 pr-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
            Bằng việc đăng ký, bạn đồng ý với <Link href="/policy" className="text-primary hover:underline font-medium">Điều khoản</Link> &amp; <Link href="/policy" className="text-primary hover:underline font-medium">Chính sách bảo mật</Link>.
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs sm:text-sm h-11 shadow-md shadow-primary/25 gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
            <span>{loading ? 'Đang gửi mã OTP...' : 'Nhận mã OTP kích hoạt dùng thử'}</span>
          </Button>
        </form>
      )}

      {/* ================= MODE 3: OTP ================= */}
      {mode === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Nhập mã xác thực OTP 6 chữ số</Label>
            <div className="relative">
              <KeyRound className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="h-12 pl-12 text-center text-xl font-bold font-mono tracking-[0.4em] rounded-xl bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs sm:text-sm h-11 shadow-md shadow-primary/25 gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{loading ? 'Đang xác thực...' : 'Hoàn tất đăng ký & Bắt đầu'}</span>
          </Button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => setMode('register')}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition-colors font-medium"
            >
              ← Đổi thông tin đăng ký
            </button>
            <button
              type="button"
              onClick={resendOtp}
              disabled={loading}
              className="font-medium text-primary hover:underline transition-colors cursor-pointer"
            >
              Gửi lại mã OTP
            </button>
          </div>
        </form>
      )}

      {/* Footer Guarantees */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-3.5 text-xs text-slate-500 dark:text-slate-400 font-medium flex-wrap">
        <span className="flex items-center gap-1">
          <Check className="w-3.5 h-3.5 text-emerald-500" /> Dùng thử 30 ngày PRO
        </span>
        <span className="flex items-center gap-1">
          <Check className="w-3.5 h-3.5 text-emerald-500" /> Không cần thẻ ngân hàng
        </span>
      </div>
    </div>
  );
}

function AuthLoadingShell() {
  return (
    <div className="max-w-[480px] sm:max-w-[500px] w-full min-h-[460px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-[28px] border border-slate-200 dark:border-slate-800 shadow-xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );
}

export default function AuthUnifiedPage() {
  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col justify-between overflow-x-hidden transition-colors duration-200">

      {/* ================= LIGHT MODE BACKGROUND IMAGE ================= */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0 block dark:hidden transition-opacity duration-300"
        style={{
          backgroundImage: 'url(/images/background-auth.png)',
        }}
      />

      {/* ================= DARK MODE BACKGROUND IMAGE ================= */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0 hidden dark:block transition-opacity duration-300"
        style={{
          backgroundImage: 'url(/images/background-auth-dark.png)',
        }}
      />

      {/* Top Header */}
      <header className="relative z-10 px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 no-underline group bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="w-7 h-7 rounded-xl flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-semibold text-sm text-slate-900 dark:text-white tracking-normal">
            ViChat
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            v2.0
          </span>
        </Link>

        <div className="flex items-center gap-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-1 rounded-full border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Centered Floating Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <Suspense fallback={<AuthLoadingShell />}>
          <AuthFormInner />
        </Suspense>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 px-6 py-4 max-w-6xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 dark:text-slate-300 gap-2">
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200/60 dark:border-slate-800/60">
          © 2026 ViChat SaaS Platform. All rights reserved.
        </div>
        <div className="flex items-center gap-4 text-xs bg-white/70 dark:bg-slate-900/70 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200/60 dark:border-slate-800/60">
          <Link href="/policy" className="hover:text-primary transition font-medium">Điều khoản &amp; Bảo mật</Link>
          <span>·</span>
          <span>Hỗ trợ kỹ thuật 24/7</span>
        </div>
      </footer>
    </div>
  );
}

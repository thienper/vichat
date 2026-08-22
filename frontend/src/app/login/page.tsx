'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import PlatformLogo from '@/components/common/PlatformLogo';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Building2, User, Phone, KeyRound, CheckCircle2,
  ShieldCheck, MessageSquare, Bot, ArrowLeft,
  Sparkles, Zap, MessageCircle, Check, Star,
  Shield, Globe, ShoppingCart, RefreshCw,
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

  // Quick Demo fill
  const handleFillDemo = () => {
    setEmail('demo@vichat.vn');
    setPassword('Vichat@2026');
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
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gửi lại OTP thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[480px] lg:max-w-[1080px] w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-all duration-300">

      {/* ================= LEFT SIDE: Light & Fresh Live AI Showcase ================= */}
      <div className="hidden lg:flex lg:col-span-5 relative p-7 sm:p-8 flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-50/80 via-indigo-50/40 to-sky-50/50 dark:from-slate-900 dark:via-slate-900/90 dark:to-indigo-950/40 border-r border-slate-200/80 dark:border-slate-800">
        {/* Soft Ambient Background Orbs */}
        <div className="absolute -top-16 -left-16 w-56 h-56 bg-primary/10 dark:bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-sky-400/10 dark:bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header & Tagline */}
        <div className="relative space-y-2.5 z-10">
          <Badge variant="outline" className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border-primary/25 text-primary dark:text-primary-300 gap-1.5 py-1 px-3 text-xs font-medium rounded-full shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Nền tảng CRM &amp; AI Đa Kênh</span>
          </Badge>

          <h3 className="text-xl sm:text-2xl font-medium font-heading tracking-normal text-[#1D2939] dark:text-slate-100 leading-snug">
            Bứt phá doanh số với <span className="bg-gradient-to-r from-primary via-indigo-600 to-sky-600 bg-clip-text text-transparent font-semibold">ViChat AI</span>
          </h3>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
            Hợp nhất hội thoại từ Zalo, Facebook, TikTok, Shopee và Telegram. Tự động tư vấn và tạo đơn hàng tức thì 24/7.
          </p>
        </div>

        {/* Center Live Simulation Card (Crisp White Card with Soft Shadow) */}
        <div className="relative my-3 z-10 space-y-2.5">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md shadow-slate-900/5 space-y-2.5">

            {/* Simulation Header with Multi-Channel Badges */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-medium text-[#1D2939] dark:text-slate-200 text-xs">Hộp thư hội thoại trực tiếp</span>
              </div>
              <div className="flex items-center gap-1.5">
                <PlatformLogo platform="zalo" size="xs" />
                <PlatformLogo platform="facebook" size="xs" />
                <PlatformLogo platform="telegram" size="xs" />
                <PlatformLogo platform="shopee" size="xs" />
                <PlatformLogo platform="tiktok" size="xs" />
              </div>
            </div>

            {/* Message 1: Inbound Customer Bubble */}
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center text-[11px] font-semibold shrink-0 border border-blue-200/60">
                L
              </div>
              <div className="space-y-1 max-w-[84%]">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  <span>Chị Lan Hương</span>
                  <span>·</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">Zalo OA</span>
                  <span>·</span>
                  <span>Vừa xong</span>
                </div>
                <div className="p-2.5 rounded-2xl rounded-tl-xs bg-slate-100/90 dark:bg-slate-800 text-[#1D2939] dark:text-slate-100 text-xs leading-relaxed border border-slate-200/60 dark:border-slate-700/50 font-normal">
                  Shop ơi combo khóa vân tay SP001 còn khuyến mãi giảm giá không ạ?
                </div>
              </div>
            </div>

            {/* Message 2: ViChat AI Assistant Bubble */}
            <div className="flex items-start gap-2 justify-end">
              <div className="space-y-1.5 max-w-[88%] text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Badge variant="default" className="text-[9.5px] px-2 py-0.5 h-4.5 bg-primary text-white gap-1 font-semibold rounded-full shadow-xs">
                    <Bot className="w-2.5 h-2.5" /> Trợ lý AI phản hồi 0.5s
                  </Badge>
                </div>
                <div className="p-2.5 rounded-2xl rounded-tr-xs bg-primary text-white text-xs text-left leading-relaxed shadow-sm shadow-primary/20 font-normal">
                  Dạ chào Chị Lan! Mẫu SP001 đang có ưu đãi <strong>1.850.000đ (giảm 20%)</strong> kèm tặng công lắp đặt. Em tạo đơn giữ hàng cho mình ngay nhé ✨
                </div>

                {/* Live Auto-Order Notification Box */}
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-left flex items-center justify-between text-[11px] gap-2">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-medium truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Tạo đơn: #VC-8899 (1.850.000đ)</span>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-600 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded-md border border-emerald-200 shrink-0">
                    Auto-Sync
                  </span>
                </div>
              </div>

              <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-semibold shrink-0 shadow-xs mt-1">
                <Bot className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* 3 Micro-feature Highlights */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center gap-0.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 leading-tight">Phản hồi 24/7</span>
            </div>
            <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center gap-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 leading-tight">Anti-ban Zalo</span>
            </div>
            <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center gap-0.5">
              <ShoppingCart className="w-3.5 h-3.5 text-primary" />
              <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 leading-tight">Chốt đơn tự động</span>
            </div>
          </div>
        </div>

        {/* Bottom Social Proof & Trust Badges */}
        <div className="relative z-10 pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-1.5 overflow-hidden">
              {['bg-sky-500', 'bg-indigo-500', 'bg-purple-500', 'bg-emerald-500'].map((color, i) => (
                <div key={i} className={`inline-block h-5 w-5 rounded-full ${color} ring-2 ring-white dark:ring-slate-900 text-[9px] text-white flex items-center justify-center font-bold`}>
                  ✓
                </div>
              ))}
            </div>
            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">260,000+ doanh nghiệp</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-amber-500 font-semibold">
            <Star className="w-3 h-3 fill-amber-400" />
            <span>4.9/5</span>
          </div>
        </div>
      </div>

      {/* ================= RIGHT SIDE: Well-Balanced, Cohesive Auth Form ================= */}
      <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4 bg-white dark:bg-slate-900 w-full">
        {/* Header Title & Subtitle */}
        <div className="space-y-1 text-left">
          <h2 className="text-xl sm:text-2xl font-medium font-heading tracking-normal text-[#1D2939] dark:text-slate-100">
            {mode === 'login' && 'Chào mừng trở lại'}
            {mode === 'register' && 'Tạo tài khoản dùng thử PRO'}
            {mode === 'otp' && 'Xác thực tài khoản'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
            {mode === 'login' && 'Đăng nhập để quản lý hội thoại đa kênh và trợ lý AI của bạn.'}
            {mode === 'register' && 'Trải nghiệm 30 ngày đầy đủ tính năng PRO · Không cần thẻ thanh toán.'}
            {mode === 'otp' && `Nhập mã xác thực 6 chữ số đã gửi đến email ${email}`}
          </p>
        </div>

        {/* Clean Segmented Tab Switcher */}
        {mode !== 'otp' && (
          <div className="p-1 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1 border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-700 text-[#1D2939] dark:text-white shadow-xs font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-700 text-[#1D2939] dark:text-white shadow-xs font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Đăng ký tài khoản
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2 animate-in fade-in">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Info Alert */}
        {infoMsg && (
          <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 text-xs font-medium flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* ================= MODE 1: LOGIN ================= */}
        {mode === 'login' && (
          <div className="space-y-3.5">
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Email đăng nhập</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-10 pl-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:text-primary-600 font-medium transition-colors"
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
                    className="h-10 pl-10 pr-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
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
                className="w-full rounded-xl bg-primary hover:bg-primary-600 text-white font-medium text-xs h-10 shadow-primary-btn gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập vào hệ thống'}</span>
              </Button>
            </form>

            {/* Quick Demo Shortcut Pill */}
            <div className="p-2.5 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/80 dark:border-violet-800/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-violet-900 dark:text-violet-300 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-[11.5px]">Thử nghiệm hệ thống tức thì:</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[11px] font-semibold text-primary hover:text-primary-700 dark:hover:text-primary-300 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-violet-200 dark:border-violet-700 shadow-xs cursor-pointer transition-all hover:scale-105 active:scale-95"
              >
                Điền mẫu Demo ⚡
              </button>
            </div>
          </div>
        )}

        {/* ================= MODE 2: REGISTER ================= */}
        {mode === 'register' && (
          <form onSubmit={handleSendRegisterOtp} className="space-y-2.5">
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
                  className="h-9.5 pl-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                    className="h-9.5 pl-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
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
                    className="h-9.5 pl-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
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
                  className="h-9.5 pl-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu bảo mật</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="h-9.5 pl-10 pr-10 text-xs rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors font-normal"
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
              Bằng việc đăng ký, bạn đồng ý với <Link href="/policy" className="text-primary hover:underline font-medium">Điều khoản dịch vụ</Link> &amp; <Link href="/policy" className="text-primary hover:underline font-medium">Chính sách bảo mật</Link>.
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary hover:bg-primary-600 text-white font-medium text-xs h-10 shadow-primary-btn gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>{loading ? 'Đang gửi mã OTP...' : 'Nhận mã OTP kích hoạt dùng thử'}</span>
            </Button>
          </form>
        )}

        {/* ================= MODE 3: OTP ================= */}
        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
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
                  className="h-11 pl-12 text-center text-lg font-bold font-mono tracking-[0.4em] rounded-xl bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-primary transition-colors"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary hover:bg-primary-600 text-white font-medium text-xs h-10 shadow-primary-btn gap-2 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{loading ? 'Đang xác thực...' : 'Hoàn tất đăng ký & Bắt đầu'}</span>
            </Button>

            <div className="flex items-center justify-between text-xs pt-0.5">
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
                className="font-medium text-primary hover:text-primary-600 transition-colors cursor-pointer"
              >
                Gửi lại mã OTP
              </button>
            </div>
          </form>
        )}

        {/* Footer Guarantees */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-3.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium flex-wrap">
          <span className="flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-500" /> Dùng thử 30 ngày PRO
          </span>
          <span className="flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-500" /> Kích hoạt tức thì 30s
          </span>
          <span className="flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-500" /> Không cần thẻ ngân hàng
          </span>
        </div>
      </div>
    </div>
  );
}

function AuthLoadingShell() {
  return (
    <div className="max-w-[1080px] w-full min-h-[500px] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );
}

export default function AuthUnifiedPage() {
  return (
    <div className="relative min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] text-[#1D2939] dark:text-slate-100 font-sans antialiased flex flex-col justify-between overflow-x-hidden transition-colors duration-200">

      {/* Background Decorative Mesh Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-primary/8 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[450px] h-[450px] bg-sky-400/8 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] bg-indigo-500/8 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:28px_28px]" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 no-underline group">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-0.5">
            <span className="font-semibold text-base text-[#1D2939] dark:text-slate-100 tracking-normal block">
              ViChat
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block uppercase tracking-wider">
              Omnichannel AI CRM
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Centered Floating Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-2">
        <Suspense fallback={<AuthLoadingShell />}>
          <AuthFormInner />
        </Suspense>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 px-6 py-4 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
        <p>© 2026 ViChat SaaS Platform. All rights reserved.</p>
        <div className="flex items-center gap-4 text-[11px]">
          <Link href="/policy" className="hover:text-primary transition">Điều khoản &amp; Bảo mật</Link>
          <span>·</span>
          <span>Hỗ trợ kỹ thuật 24/7</span>
        </div>
      </footer>
    </div>
  );
}

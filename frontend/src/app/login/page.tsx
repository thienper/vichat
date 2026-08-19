'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Building2, User, Phone, KeyRound, CheckCircle2,
  ShieldCheck, MessageSquare, Bot, ArrowLeft,
  Sparkles, Zap, MessageCircle, Check, Star,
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
    <div className="max-w-[1020px] w-full bg-card/95 backdrop-blur-2xl rounded-3xl border border-border/80 shadow-2xl shadow-primary/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px] transition-all duration-300">
      
      {/* ================= LEFT SIDE: Live AI & Omnichannel Showcase ================= */}
      <div className="lg:col-span-5 relative p-8 sm:p-10 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-primary/15 via-sky-500/10 to-indigo-600/15 border-b lg:border-b-0 lg:border-r border-border">
        {/* Background Ambient Glows */}
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header Badge */}
        <div className="relative space-y-3 z-10">
          <Badge variant="outline" className="bg-background/80 backdrop-blur-md border-primary/30 text-primary gap-1.5 py-1 px-3 text-xs font-semibold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Omnichannel AI Platform</span>
          </Badge>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
            Đột phá doanh thu với <span className="bg-gradient-to-r from-primary via-indigo-500 to-sky-500 bg-clip-text text-transparent">VieChat AI</span>
          </h3>
        </div>

        {/* Center Live Simulation Card */}
        <div className="relative my-6 z-10 space-y-3">
          <div className="p-4 rounded-2xl bg-background/90 dark:bg-slate-900/90 border border-border/80 shadow-lg backdrop-blur-md space-y-3.5">
            
            {/* Simulation Header */}
            <div className="flex items-center justify-between pb-2 border-b border-border/60 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-foreground">Hộp thư hội thoại trực tiếp</span>
              </div>
              <Badge variant="secondary" className="text-[10px] font-mono px-1.5 py-0 bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20">
                Zalo · FB · Tele
              </Badge>
            </div>

            {/* Message 1: Inbound Customer */}
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
                T
              </div>
              <div className="space-y-1 max-w-[82%]">
                <span className="text-[10px] text-muted-foreground font-medium">Khách hàng · 19:00</span>
                <div className="p-2.5 rounded-2xl rounded-tl-xs bg-muted/70 text-foreground text-xs leading-relaxed">
                  Shop ơi combo sản phẩm này còn hàng không? Tư vấn giúp mình với ạ!
                </div>
              </div>
            </div>

            {/* Message 2: VieChat AI Co-pilot */}
            <div className="flex items-start gap-2.5 justify-end">
              <div className="space-y-1 max-w-[88%] text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Badge variant="default" className="text-[9px] px-1.5 py-0 h-4 bg-primary text-primary-foreground gap-1">
                    <Bot className="w-2.5 h-2.5" /> AI Phản hồi 0.5s
                  </Badge>
                </div>
                <div className="p-2.5 rounded-2xl rounded-tr-xs bg-primary text-primary-foreground text-xs text-left leading-relaxed shadow-xs">
                  Dạ chào bạn! Combo hiện còn 3 suất ưu đãi <strong>giảm 20%</strong> kèm quà tặng. Em tạo đơn giữ hàng cho mình ngay nhé ✨
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Mini Feature Bullets */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="p-2 rounded-xl bg-background/60 backdrop-blur-xs border border-border/60 flex items-center gap-2 text-xs">
              <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="font-medium text-[11px] text-foreground truncate">Tự động trả lời 24/7</span>
            </div>
            <div className="p-2 rounded-xl bg-background/60 backdrop-blur-xs border border-border/60 flex items-center gap-2 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="font-medium text-[11px] text-foreground truncate">Chống ban đa kênh</span>
            </div>
          </div>
        </div>

        {/* Bottom Social Proof */}
        <div className="relative z-10 pt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <div className="flex -space-x-1.5 overflow-hidden">
            {['bg-sky-500', 'bg-indigo-500', 'bg-purple-500', 'bg-emerald-500'].map((color, i) => (
              <div key={i} className={`inline-block h-5 w-5 rounded-full ${color} ring-2 ring-background text-[9px] text-white flex items-center justify-center font-bold`}>
                ✓
              </div>
            ))}
          </div>
          <span className="text-[11px] font-medium">Hơn 2,500+ chủ shop & doanh nghiệp tin dùng</span>
        </div>
      </div>

      {/* ================= RIGHT SIDE: Auth Form ================= */}
      <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-6 bg-card">
        <div>
          {/* Header Title */}
          <div className="space-y-1.5 text-left">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {mode === 'login' && 'Chào mừng trở lại'}
              {mode === 'register' && 'Bắt đầu dùng thử miễn phí'}
              {mode === 'otp' && 'Xác thực tài khoản'}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {mode === 'login' && 'Đăng nhập để quản lý hội thoại đa kênh và trợ lý AI của bạn.'}
              {mode === 'register' && 'Trải nghiệm trọn vẹn 100% tính năng PRO trong 30 ngày.'}
              {mode === 'otp' && `Nhập mã xác thực 6 chữ số đã gửi đến email ${email}`}
            </p>
          </div>

          {/* Toggle Tab Bar */}
          {mode !== 'otp' && (
            <div className="mt-5 p-1 rounded-2xl bg-muted/70 flex items-center gap-1 border border-border">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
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
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Đăng ký tài khoản
              </button>
            </div>
          )}
        </div>

        {/* Error Message Alert */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium flex items-center gap-2 animate-in fade-in">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Info Message Alert */}
        {infoMsg && (
          <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 text-xs font-medium flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Dev OTP helper banner */}
        {devOtp && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-mono">
            Mã OTP thử nghiệm (Dev): <strong>{devOtp}</strong>
          </div>
        )}

        {/* ================= MODE 1: LOGIN ================= */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Email đăng nhập</Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="h-11 pl-10 text-xs rounded-xl bg-background border-border"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium text-foreground">Mật khẩu</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu của bạn"
                  className="h-11 pl-10 pr-10 text-xs rounded-xl bg-background border-border"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-lg shadow-primary/20 gap-2 cursor-pointer mt-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập vào hệ thống'}</span>
            </Button>
          </form>
        )}

        {/* ================= MODE 2: REGISTER ================= */}
        {mode === 'register' && (
          <form onSubmit={handleSendRegisterOtp} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium text-foreground">Tên doanh nghiệp / Cửa hàng</Label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Công ty TNHH / Shop Thời Trang..."
                  className="h-10 pl-10 text-xs rounded-xl bg-background border-border"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-foreground">Họ và tên</Label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="h-10 pl-10 text-xs rounded-xl bg-background border-border"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-foreground">Số điện thoại</Label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0987 654 321"
                    className="h-10 pl-10 text-xs rounded-xl bg-background border-border"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-foreground">Email đăng ký</Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="h-10 pl-10 text-xs rounded-xl bg-background border-border"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-foreground">Mật khẩu</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="h-10 pl-10 pr-10 text-xs rounded-xl bg-background border-border"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-lg shadow-primary/20 gap-2 cursor-pointer mt-1"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>{loading ? 'Đang gửi mã OTP...' : 'Nhận mã OTP xác thực'}</span>
            </Button>
          </form>
        )}

        {/* ================= MODE 3: OTP ================= */}
        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">Nhập mã OTP 6 chữ số</Label>
              <div className="relative">
                <KeyRound className="w-5 h-5 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="h-12 pl-12 text-center text-lg font-bold tracking-[0.4em] rounded-xl bg-background border-border"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-lg shadow-primary/20 gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{loading ? 'Đang xác thực...' : 'Hoàn tất đăng ký & Bắt đầu'}</span>
            </Button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setMode('register')}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ← Đổi thông tin
              </button>
              <button
                type="button"
                onClick={resendOtp}
                disabled={loading}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Gửi lại mã OTP
              </button>
            </div>
          </form>
        )}

        {/* Footer Guarantees */}
        <div className="pt-4 border-t border-border flex items-center justify-center gap-4 text-[11px] text-muted-foreground font-medium flex-wrap">
          <span className="flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-500" /> Dùng thử 30 ngày đầy đủ PRO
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
    <div className="max-w-[1020px] w-full min-h-[580px] bg-card rounded-3xl border border-border shadow-2xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );
}

export default function AuthUnifiedPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground font-sans antialiased flex flex-col justify-between overflow-x-hidden transition-colors duration-200">
      
      {/* Background Decorative Mesh Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[450px] h-[450px] bg-sky-500/10 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:28px_28px]" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 no-underline group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-sky-500 p-0.5 shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="VieChat Logo"
              className="w-full h-full object-contain rounded-[10px] bg-background"
            />
          </div>
          <div className="space-y-0.5">
            <span className="font-bold text-base text-foreground tracking-tight block">
              VieChat
            </span>
            <span className="text-[10px] text-muted-foreground font-medium block uppercase tracking-wider">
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
      <footer className="relative z-10 px-6 py-4 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
        <p>© 2026 VieChat SaaS Platform. All rights reserved.</p>
        <div className="flex items-center gap-4 text-[11px]">
          <Link href="/policy" className="hover:text-foreground transition">Điều khoản & Bảo mật</Link>
          <span>·</span>
          <span>Hỗ trợ kỹ thuật 24/7</span>
        </div>
      </footer>
    </div>
  );
}

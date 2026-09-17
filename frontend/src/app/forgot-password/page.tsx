'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { Mail, Lock, Eye, EyeOff, KeyRound, Loader2, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await AuthService.sendForgotPasswordOtp(email);
      setSuccessMsg(res.message || 'Mã OTP đã được gửi đến email của bạn.');
      toast.success('Đã gửi mã OTP khôi phục mật khẩu!');
      setStep(2);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email.');
      toast.error(err?.message || 'Không thể gửi mã OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    setLoading(true);
    try {
      const res = await AuthService.resetPassword(email, otp, newPassword);
      toast.success(res.message || 'Đặt lại mật khẩu thành công!');
      setTimeout(() => {
        router.push('/login');
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đặt lại mật khẩu thất bại.');
      toast.error(err?.message || 'Đặt lại mật khẩu thất bại');
    } finally {
      setLoading(false);
    }
  };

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

      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="max-w-[480px] sm:max-w-[500px] w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-[28px] border border-white/80 dark:border-slate-800/90 shadow-2xl shadow-purple-950/15 p-7 sm:p-9 space-y-6">
          <div className="space-y-1.5 text-left">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại đăng nhập
            </Link>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Khôi phục mật khẩu
            </h2>
            <p className="text-xs text-muted-foreground">
              {step === 1
                ? 'Nhập email tài khoản của bạn để nhận mã OTP xác thực khôi phục'
                : `Nhập mã xác thực 6 chữ số đã được gửi tới email ${email}`}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Email đăng ký</Label>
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

              <Button
                type="submit"
                disabled={loading || !email}
                className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-lg shadow-primary/20 gap-2 cursor-pointer mt-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{loading ? 'Đang gửi mã...' : 'Nhận mã OTP khôi phục'}</span>
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Mã OTP (6 chữ số)</Label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="••••••"
                    className="h-11 pl-10 text-center font-bold tracking-[0.3em] text-sm rounded-xl bg-background border-border"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Mật khẩu mới</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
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

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Xác nhận mật khẩu</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="h-11 pl-10 pr-10 text-xs rounded-xl bg-background border-border"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || !otp || !newPassword || !confirmPassword}
                className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-lg shadow-primary/20 gap-2 cursor-pointer mt-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{loading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}</span>
              </Button>
            </form>
          )}
        </div>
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

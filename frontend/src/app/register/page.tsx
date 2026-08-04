'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthLeftBanner from '@/components/auth/AuthLeftBanner';
import { AuthService } from '@/services/auth.service';
import {
  Building2, User, Phone, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, KeyRound,
} from 'lucide-react';

type Step = 'form' | 'otp';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('form');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (AuthService.isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [router]);

  // Step 1: send OTP to the provided email
  const handleSendOtp = async (e: React.FormEvent) => {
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
      setStep('otp');
      setInfoMsg(res.message || `Mã OTP đã được gửi tới ${email}`);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gửi mã OTP thất bại. Vui lòng thử lại.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: verify OTP and complete registration
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.verifyOtp(email, otp);
      router.push('/dashboard');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Xác thực OTP thất bại. Vui lòng thử lại.';
      setErrorMsg(message);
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
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gửi lại OTP thất bại.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Left Half Showcase Banner */}
      <AuthLeftBanner />

      {/* Right Half Form Area */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14 overflow-y-auto bg-white">
        <div className="max-w-[440px] w-full space-y-6 my-auto">
          {/* Top Back Link */}
          {step === 'form' ? (
            <Link
              href="/login"
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition flex items-center gap-1.5 cursor-pointer no-underline"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại trang đăng nhập
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStep('form');
                setErrorMsg('');
                setInfoMsg('');
                setOtp('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại thông tin đăng ký
            </button>
          )}

          {/* Form Header */}
          {step === 'form' ? (
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Đăng ký dùng thử
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Trải nghiệm đầy đủ 100% tính năng PRO trong 30 ngày miễn phí
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Xác thực OTP
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Nhập mã 6 chữ số đã được gửi tới <span className="font-bold text-slate-700">{email}</span>
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {step === 'otp' && infoMsg && (
            <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold">
              {infoMsg}
            </div>
          )}

          {step === 'form' ? (
            /* ── Registration Form ── */
            <form onSubmit={handleSendOtp} className="space-y-4">
              {/* Company Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Tên công ty / Doanh nghiệp *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Nhập tên công ty"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              {/* Full Name & Phone Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Họ và tên *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Họ và tên"
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Số điện thoại *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Email đăng nhập *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nhap@email.com"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mật khẩu * <span className="font-normal text-slate-400">(tối thiểu 6 ký tự)</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Đang gửi mã...' : 'GỬI MÃ OTP XÁC THỰC'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* ── OTP Verification Form ── */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mã OTP *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Nhập mã 6 chữ số"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold tracking-[0.3em] text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Đang xác thực...' : 'HOÀN TẤT ĐĂNG KÝ'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={loading}
                  className="text-xs font-bold text-violet-600 hover:underline cursor-pointer disabled:opacity-50"
                >
                  Gửi lại mã OTP
                </button>
              </div>
            </form>
          )}

          {/* Footer Link to Login */}
          <div className="text-center pt-1">
            <span className="text-xs text-slate-500 font-medium">
              Đã có tài khoản?{' '}
            </span>
            <Link
              href="/login"
              className="text-xs font-extrabold text-violet-600 hover:underline cursor-pointer no-underline"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

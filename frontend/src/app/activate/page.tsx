'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthLeftBanner from '@/components/auth/AuthLeftBanner';
import { StaffService, ActivationInfo } from '@/services/staff.service';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ActivatePage() {
  return (
    <div className="min-h-screen flex bg-slate-50">
      <Suspense fallback={<ActivateLoadingShell />}>
        <ActivateContent />
      </Suspense>
    </div>
  );
}

// Loading shell hiển thị trong khi chờ useSearchParams trên Next.js 16
function ActivateLoadingShell() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
    </div>
  );
}

function ActivateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [info, setInfo] = useState<ActivationInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Lấy thông tin kích hoạt qua token
  useEffect(() => {
    if (!token) {
      setLoadError('Thiếu token kích hoạt. Vui lòng mở link trong email lời mời.');
      setLoadingInfo(false);
      return;
    }
    let mounted = true;
    StaffService.getActivationInfo(token)
      .then((data) => {
        if (!mounted) return;
        setInfo(data);
        if (data.suggestedUsername) setUsername(data.suggestedUsername);
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError((err as Error).message || 'Link kích hoạt không hợp lệ hoặc đã hết hạn.');
      })
      .finally(() => {
        if (mounted) setLoadingInfo(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Mật khẩu nhập lại không khớp');
      return;
    }
    if (password.length < 6) {
      toast.error('Mật khẩu tối thiểu 6 ký tự');
      return;
    }
    if (info?.hasPreassignedUsername && !username.trim()) {
      toast.error('Vui lòng nhập username');
      return;
    }
    setSubmitting(true);
    try {
      await StaffService.activate({
        token,
        password,
        username: info?.hasPreassignedUsername ? username.trim() : undefined,
      });
      toast.success('Kích hoạt tài khoản thành công! Đang chuyển sang trang đăng nhập...');
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) {
      toast.error((err as Error).message || 'Không thể kích hoạt tài khoản');
    } finally {
      setSubmitting(false);
    }
  };

  const roleLabel = info?.role === 'manager' ? 'Quản lý' : 'Nhân viên';

  return (
    <>
      <AuthLeftBanner />
      <div className="flex-1 flex items-center justify-center p-3.5 sm:p-6 lg:p-10 bg-slate-50">
        <div className="w-full max-w-[480px]">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-primary-600 transition mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại đăng nhập
          </Link>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden">
            <div className="px-5 sm:px-8 pt-6 sm:pt-8 pb-2 text-center">
              <div className="inline-flex w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary-50 text-primary-600 items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 mb-1">
                Kích hoạt tài khoản
              </h1>
              <p className="text-xs text-slate-500">
                Chào mừng bạn đến với ViChat. Đặt mật khẩu để bắt đầu sử dụng.
              </p>
            </div>

            <div className="p-5 sm:p-8">
              {loadingInfo ? (
                <div className="py-12 text-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  <p className="text-xs font-medium">Đang xác thực link...</p>
                </div>
              ) : loadError ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold mb-1">Không thể kích hoạt</p>
                    <p>{loadError}</p>
                    <p className="mt-2">
                      Vui lòng liên hệ quản lý của bạn để được gửi lại lời mời.
                    </p>
                  </div>
                </div>
              ) : info ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Thông tin tài khoản */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-bold text-slate-700">{info.email}</span>
                    </div>
                    {info.displayName && (
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{info.displayName}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-extrabold text-primary-700 pt-1">
                      <ShieldCheck className="w-3 h-3" />
                      Vai trò: {roleLabel} tại {info.tenantName}
                    </div>
                  </div>

                  {/* Username */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Username{' '}
                      {!info.hasPreassignedUsername && (
                        <span className="text-slate-400 font-normal">(tuỳ chọn)</span>
                      )}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={info.suggestedUsername || 'username'}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Confirm password */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nhập lại mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={6}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full mt-2 py-3 rounded-xl bg-primary-500 text-white text-sm font-bold hover:bg-primary-600 active:scale-[0.99] transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Kích hoạt & Đăng nhập
                  </button>

                  <p className="text-[10px] text-slate-400 text-center pt-1">
                    Link có hiệu lực đến {new Date(info.expiresAt).toLocaleString('vi-VN')}
                  </p>
                </form>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
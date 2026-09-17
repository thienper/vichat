'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Phone,
  Mail,
  User,
  Building2,
  Users,
  CheckCircle2,
  Calendar,
  Send,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { ApiService } from '@/services/api.service';
import { useLenis } from '@/components/providers/SmoothScrollProvider';
import toast from 'react-hot-toast';

interface DemoBookingModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  bannerId?: string;
  source?: string;
}

const INTEREST_OPTIONS = [
  'Zalo Cá Nhân (Chống Khóa)',
  'Zalo OA & Fanpage Facebook',
  'Trợ Lý AI Tự Động Chốt Đơn',
  'Quản Lý Đơn Hàng Đa Kênh',
  'Báo Giá Gói Khởi Nghiệp / SME',
];

export default function DemoBookingModal({
  isOpen: propIsOpen,
  onClose: propOnClose,
  bannerId: propBannerId,
  source: propSource = 'landing_popup',
}: DemoBookingModalProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [source, setSource] = useState<string>(propSource);
  const [bannerId, setBannerId] = useState<string | undefined>(propBannerId);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessScale, setBusinessScale] = useState('small');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Zalo Cá Nhân (Chống Khóa)',
    'Trợ Lý AI Tự Động Chốt Đơn',
  ]);
  const [notes, setNotes] = useState('');

  // States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState<{ fullName: string; phone: string } | null>(null);

  const { lenis } = useLenis();

  // Lock background scroll and stop Lenis smooth scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    lenis?.stop();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      lenis?.start();
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, lenis]);

  // Sync with prop if provided
  useEffect(() => {
    if (propIsOpen !== undefined) {
      setIsOpen(propIsOpen);
    }
  }, [propIsOpen]);

  // Global event listener for `open-demo-booking`
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ bannerId?: string; source?: string; bannerTitle?: string }>;
      if (customEvent.detail) {
        if (customEvent.detail.bannerId) setBannerId(customEvent.detail.bannerId);
        if (customEvent.detail.source) setSource(customEvent.detail.source);
      }
      setIsSuccess(false);
      setIsOpen(true);
    };

    window.addEventListener('open-demo-booking', handleOpenEvent);

    // Also support #demo, #demo-booking hash navigation or query param
    const checkLocationHash = () => {
      if (typeof window !== 'undefined') {
        const h = window.location.hash.toLowerCase();
        if (
          h === '#demo' ||
          h === '#demo-booking' ||
          h === '#book-demo' ||
          h === '#dat-lich-demo' ||
          h === '#dat-lich'
        ) {
          setIsSuccess(false);
          setIsOpen(true);
        }
      }
    };

    checkLocationHash();
    window.addEventListener('hashchange', checkLocationHash);

    // Intercept clicks on any <a href="#demo" or "#demo-booking">
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (
          href === '#demo' ||
          href === '#demo-booking' ||
          href === '#book-demo' ||
          href === '#dat-lich-demo' ||
          href === '#dat-lich'
        ) {
          e.preventDefault();
          setIsSuccess(false);
          setIsOpen(true);
        }
      }
    };

    window.addEventListener('click', handleGlobalClick);

    return () => {
      window.removeEventListener('open-demo-booking', handleOpenEvent);
      window.removeEventListener('hashchange', checkLocationHash);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    if (propOnClose) propOnClose();
  };

  const toggleInterest = (item: string) => {
    if (selectedInterests.includes(item)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== item));
    } else {
      setSelectedInterests([...selectedInterests, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic Validation
    if (!fullName.trim()) {
      toast.error('Vui lòng nhập họ và tên của bạn');
      return;
    }

    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      toast.error('Vui lòng nhập số điện thoại liên hệ');
      return;
    }

    const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
    if (!phoneRegex.test(cleanPhone)) {
      toast.error('Số điện thoại không đúng định dạng (VD: 0912345678)');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      toast.error('Vui lòng nhập địa chỉ email hợp lệ');
      return;
    }

    try {
      setIsSubmitting(true);

      const combinedNotes = [
        notes.trim() ? `Ghi chú: ${notes.trim()}` : '',
        selectedInterests.length > 0 ? `Nhu cầu: ${selectedInterests.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      await ApiService.post('/demo-bookings', {
        fullName: fullName.trim(),
        phone: cleanPhone,
        email: email.trim().toLowerCase(),
        companyName: companyName.trim() || undefined,
        businessScale,
        notes: combinedNotes || undefined,
        source: source || 'landing_modal',
        bannerId: bannerId || undefined,
      });

      setSubmittedData({ fullName: fullName.trim(), phone: cleanPhone });
      setIsSuccess(true);
      toast.success('Gửi yêu cầu đặt lịch thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      data-lenis-prevent="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200 overscroll-contain"
    >
      <div
        data-lenis-prevent="true"
        className="relative max-w-lg w-full max-h-[90vh] rounded-3xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col overscroll-contain"
        style={{
          boxShadow: '0 25px 60px -15px rgba(124, 58, 237, 0.25)',
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Đóng"
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {!isSuccess ? (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Header with gradient badge */}
            <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800 relative bg-gradient-to-br from-purple-50/60 via-indigo-50/30 to-transparent dark:from-purple-950/20 dark:via-transparent dark:to-transparent shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 text-[11px] font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>TRẢI NGHIỆM MIỄN PHÍ 1-1</span>
              </div>
              <h2 id="demo-modal-title" className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Đặt Lịch Trải Nghiệm Demo ViChat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Đội ngũ chuyên gia ViChat sẽ liên hệ tư vấn trực tiếp kịch bản bán hàng tự động & đồng bộ hội thoại đa kênh cho mô hình của bạn.
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              data-lenis-prevent="true"
              className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0 overscroll-contain"
            >
              {/* Row 1: Full name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-purple-600" />
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Nguyễn Văn Nam"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    Số điện thoại / Zalo *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="VD: 0912 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Row 2: Email & Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-indigo-600" />
                    Địa chỉ Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.vn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Tên Shop / Doanh nghiệp
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Thời Trang Mộc, ViChat Corp..."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Business Scale */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  Quy mô đội ngũ tư vấn / bán hàng
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'small', label: '< 5 người' },
                    { id: 'sme', label: '5 - 20 người' },
                    { id: 'enterprise', label: '> 20 người' },
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setBusinessScale(sc.id)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                        businessScale === sc.id
                          ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feature Interests */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Tính năng bạn quan tâm nhất (Chọn nhiều)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_OPTIONS.map((item) => {
                    const active = selectedInterests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-purple-600 border-purple-600 text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-300'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Khung giờ thuận tiện hoặc ghi chú thêm
                </label>
                <textarea
                  rows={2}
                  placeholder="Ví dụ: Gọi cho tôi vào buổi sáng từ 9:00 - 11:30..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs outline-none focus:border-purple-600 focus:bg-white dark:focus:bg-slate-900 transition resize-none text-slate-900 dark:text-white"
                />
              </div>

              {/* Privacy guarantee */}
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Cam kết bảo mật 100% thông tin. Không spam, không chia sẻ cho bên thứ ba.</span>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi thông tin đăng ký...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Đăng Ký Tư Vấn & Nhận Demo 1-1 Ngay</span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Success Screen */
          <div
            data-lenis-prevent="true"
            className="p-8 text-center space-y-4 overflow-y-auto flex-1 min-h-0 overscroll-contain"
          >
            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 animate-in zoom-in-50 duration-300">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                ĐĂNG KÝ THÀNH CÔNG
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Cảm ơn bạn, {submittedData?.fullName}!
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
              Chuyên viên tư vấn ViChat đã tiếp nhận thông tin và sẽ gọi trực tiếp qua số{' '}
              <strong className="text-slate-900 dark:text-white font-mono">{submittedData?.phone}</strong>{' '}
              trong vòng <strong>15 - 30 phút</strong> để sắp xếp buổi trải nghiệm demo phần mềm phù hợp nhất cho bạn.
            </p>

            <div className="pt-3">
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 shadow-md transition cursor-pointer"
              >
                Đã hiểu & Quay lại trang chủ
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

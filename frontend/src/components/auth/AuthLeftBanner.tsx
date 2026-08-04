'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Sparkles, CheckCircle2, Bot, Star } from 'lucide-react';

const carouselItems = [
  {
    badge: '⚡ AI Assistant 24/7',
    title: 'Tự động phản hồi chuẩn Persona',
    subtext: 'Trợ lý AI học tri thức sản phẩm, tự động tư vấn và chốt đơn trên Zalo & Facebook không nghỉ.',
    metrics: '99.9% Chính xác',
  },
  {
    badge: '🛡️ Thuật toán Anti-ban',
    title: 'Bảo vệ Zalo cá nhân tuyệt đối',
    subtext: 'Tự động điều tiết tần suất gửi tin, phân bổ khung giờ làm việc và chống spam nội dung trùng lặp.',
    metrics: '500+ Doanh nghiệp',
  },
  {
    badge: '💬 Hộp thư Đa kênh',
    title: 'Gom toàn bộ hội thoại về 1 nơi',
    subtext: 'Đồng bộ tin nhắn Zalo cá nhân, Zalo OA, Facebook Fanpage và Instagram DM tức thì.',
    metrics: '1.2M+ Tin nhắn/tháng',
  },
];

export default function AuthLeftBanner() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % carouselItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white p-8 lg:p-12 flex-col justify-between items-center relative overflow-hidden select-none border-r border-slate-800">
      {/* Subtle Background Glows */}
      <div className="absolute -top-20 -left-20 w-80 h-80 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-80 h-80 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Header */}
      <div className="relative z-10 flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-violet-500/30 shrink-0">
            <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight leading-none text-white">
              VieChat
            </h1>
            <span className="text-[10px] font-bold text-violet-400 tracking-widest uppercase mt-1 block">
              SAAS PLATFORM DOANH NGHIỆP
            </span>
          </div>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Hệ thống 24/7
        </span>
      </div>

      {/* Center Hero Section */}
      <div className="relative z-10 my-auto py-6 space-y-6 w-full max-w-lg mx-auto text-center flex flex-col items-center justify-center">
        {/* Top Tag Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300 text-xs font-bold mx-auto">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <span>Giải pháp Bán hàng & AI Đa kênh Thế hệ mới</span>
        </div>

        {/* Headline */}
        <h2 className="text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight text-center">
          Tối ưu hội thoại &{' '}
          <span className="bg-gradient-to-r from-violet-400 via-sky-300 to-pink-300 bg-clip-text text-transparent">
            bứt phá doanh số
          </span>
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium text-center max-w-md mx-auto">
          Nền tảng quản lý tin nhắn Zalo, Facebook, Instagram tập trung kết hợp Trợ lý AI tư vấn tự động, CRM đồng bộ đơn hàng và bộ công cụ Anti-ban an toàn tuyệt đối.
        </p>

        {/* Showcase Card */}
        <div className="relative pt-2 w-full max-w-md mx-auto text-left">
          <div className="bg-slate-800/90 rounded-2xl p-5 border border-slate-700 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/30 flex items-center justify-center font-bold shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {carouselItems[activeSlide].title}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {carouselItems[activeSlide].metrics}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] shrink-0">
                {carouselItems[activeSlide].badge}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              {carouselItems[activeSlide].subtext}
            </p>
          </div>

          {/* Stat Cards Row */}
          <div className="grid grid-cols-3 gap-3 mt-3">
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-violet-400">500+</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">DOANH NGHIỆP</div>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-emerald-400">1.2M+</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">TIN NHẮN / THÁNG</div>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-amber-400">99.9%</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">CHÍNH XÁC AI</div>
            </div>
          </div>
        </div>

        {/* Carousel Indicators */}
        <div className="flex items-center justify-center gap-2 pt-1">
          {carouselItems.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeSlide === idx ? 'w-7 bg-violet-500' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Footer Rating */}
      <div className="relative z-10 flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-semibold w-full">
        <div className="flex items-center gap-2">
          <div className="flex text-amber-400">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
          </div>
          <span className="text-[11px]">4.9/5 Đánh giá hài lòng</span>
        </div>

        <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
          <ShieldCheck className="w-4 h-4" /> SaaS Việt Nam
        </div>
      </div>
    </div>
  );
}

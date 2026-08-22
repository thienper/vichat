'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, Star, Layers, Cpu, Database, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const carouselItems = [
  {
    tag: 'AI Co-pilot',
    title: 'Tự động phản hồi chuẩn Persona',
    subtext: 'Trợ lý AI tự học catalog sản phẩm, hiểu sâu tâm lý và tư vấn chốt đơn trên Zalo & Facebook không nghỉ.',
    metric: '99.8% Chính xác',
  },
  {
    tag: 'Anti-ban Engine',
    title: 'Bảo vệ Zalo cá nhân an toàn',
    subtext: 'Tự động điều tiết tần suất gửi tin, phân bổ khung giờ làm việc và chống quét spam nội dung trùng lặp.',
    metric: '100% An toàn',
  },
  {
    tag: 'Omnichannel Inbox',
    title: 'Gom toàn bộ hội thoại về 1 nơi',
    subtext: 'Đồng bộ tin nhắn Zalo cá nhân, Zalo OA, Facebook Fanpage và Instagram DM tức thì.',
    metric: '1.2M+ Tin nhắn/tháng',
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
    <div className="hidden lg:flex lg:w-1/2 bg-slate-950 text-white p-8 lg:p-12 flex-col justify-between items-center relative overflow-hidden select-none border-r border-slate-800">
      {/* Subtle grid pattern background */}
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none opacity-40" />

      {/* Top Header Branding */}
      <div className="relative z-10 flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3">
          <img
            src="/images/logo-vichat-Photoroom.png"
            alt="ViChat Logo"
            className="w-8 h-8 object-contain rounded-lg"
          />
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white leading-none">
              ViChat
            </h1>
            <span className="text-[10px] font-mono text-slate-400 tracking-wider uppercase mt-0.5 block">
              Omnichannel AI CRM
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>v2.0 Active</span>
        </div>
      </div>

      {/* Center Showcase Area */}
      <div className="relative z-10 my-auto py-6 space-y-6 w-full max-w-md mx-auto text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[11px]">
          <span>● ViChat Enterprise Platform</span>
        </div>

        <h2 className="text-3xl lg:text-4xl font-extrabold font-heading text-white leading-tight tracking-tight">
          Hộp thư bán hàng đa kênh &amp; <span className="text-primary-300">bứt phá với AI.</span>
        </h2>

        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-normal">
          Quản lý tin nhắn Zalo, Facebook tập trung kết hợp AI tư vấn tự động, CRM đồng bộ đơn hàng và bộ công cụ Anti-ban an toàn.
        </p>

        {/* Feature Carousel Card */}
        <div className="rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-bold font-heading text-white">
                {carouselItems[activeSlide].title}
              </div>
              <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {carouselItems[activeSlide].metric}
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono text-slate-300 border-slate-700">
              {carouselItems[activeSlide].tag}
            </Badge>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {carouselItems[activeSlide].subtext}
          </p>
        </div>

        {/* Carousel Indicators */}
        <div className="flex items-center gap-1.5 pt-1">
          {carouselItems.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                activeSlide === idx ? 'w-6 bg-primary' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Footer Rating */}
      <div className="relative z-10 flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono w-full">
        <span>500+ Doanh nghiệp tin dùng</span>
        <span>© 2026 ViChat</span>
      </div>
    </div>
  );
}

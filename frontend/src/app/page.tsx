'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import { useAuthStatus } from '@/hooks/useAuthStatus';
import { PaymentService, PackageInfo } from '@/services/payment.service';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import LandingBackground from '@/components/landing/LandingBackground';
import {
  LayoutDashboard, ArrowRight, Sparkles, Bot, Zap, ShieldCheck,
  CheckCircle2, Users, Send, MessageSquare, BarChart3, Globe,
  Cpu, TrendingUp, Star, ChevronRight, ChevronDown, Check, Play, Lock, RefreshCw,
  Layers, MousePointer, Phone, Mail, MapPin, ShoppingCart, Clock,
  ArrowUpRight, Smartphone, Shield, Gift, FileSpreadsheet, Headphones,
  CheckCircle, Sliders, Database, ArrowDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PlatformLogo from '@/components/common/PlatformLogo';
import MagneticWrapper from '@/components/animations/MagneticWrapper';
import TextReveal from '@/components/animations/TextReveal';

// ================= SPOTLIGHT CARD COMPONENT =================
function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(124, 58, 237, 0.12)',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }, []);

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setCoords(null);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`relative overflow-hidden transition-all duration-300 ${className}`}
    >
      {/* Subtle dynamic cursor spotlight radial overlay */}
      {isHovered && coords && (
        <div
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-100 transition-opacity duration-300 z-10"
          style={{
            background: `radial-gradient(350px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 80%)`,
          }}
        />
      )}
      <div className="relative z-20 h-full w-full">{children}</div>
    </div>
  );
}

// ================= FAQS DATA =================
const FAQS = [
  {
    q: 'ViChat có bảo vệ tài khoản Zalo cá nhân khỏi bị khóa không (Anti-ban)?',
    a: 'Có! ViChat tích hợp bộ thuật toán Anti-ban độc quyền: tự động điều tiết tần suất gửi tin ngẫu nhiên (3s - 15s), phân bổ thời gian nghỉ ngơi sinh học ban đêm, trộn nội dung Spin-text và cảnh báo sớm giúp tài khoản Zalo của bạn luôn an toàn 100%.',
  },
  {
    q: 'Tôi có cần biết lập trình để huấn luyện Trợ lý AI không?',
    a: 'Hoàn toàn không! Bạn chỉ cần dán bảng giá, catalog sản phẩm hoặc tài liệu hướng dẫn vào trình soạn Persona. AI của ViChat (hỗ trợ Claude 3.5 Sonnet & GPT-4o) sẽ tự động học và tư vấn khách hàng chuẩn xác theo phong cách của shop.',
  },
  {
    q: 'ViChat có hỗ trợ đẩy đơn hàng về CRM hoặc Google Sheets không?',
    a: 'Có sẵn 100%! Mỗi khi chốt đơn từ đoạn chat, hệ thống tự động trích xuất Tên, SĐT, Địa chỉ và đẩy dữ liệu về Google Sheets hoặc Webhook API của CRM/ERP chỉ trong 0.5 giây.',
  },
  {
    q: 'Thời gian dùng thử miễn phí như thế nào?',
    a: 'Bạn được trải nghiệm toàn bộ tính năng của gói PRO Doanh Nghiệp trong 30 ngày hoàn toàn miễn phí mà không cần nhập thẻ tín dụng.',
  },
  {
    q: 'ViChat hỗ trợ phân quyền cho bao nhiêu nhân viên tư vấn?',
    a: 'Hệ thống hỗ trợ phân quyền đa tầng (Chủ doanh nghiệp, Quản lý, Nhân viên tư vấn) và thuật toán chia việc Round-Robin tự động giúp phân bổ khách hàng công bằng, không bị trùng lặp.',
  },
];

export default function ViChatLandingPage() {
  const isLoggedIn = useAuthStatus();
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  // Tải lại trang chủ luôn bắt đầu từ đầu trang (không khôi phục vị trí cuộn cũ),
  // trừ khi URL có #hash (vd /#pricing).
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    if (!window.location.hash) window.scrollTo(0, 0);
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  // ROI Sliders & Preset Profiles
  const [chatsPerDay, setChatsPerDay] = useState(300);
  const [teamMembers, setTeamMembers] = useState(3);
  const [avgOrderValue, setAvgOrderValue] = useState(350000);
  const [presetProfile, setPresetProfile] = useState<'small' | 'medium' | 'enterprise'>('medium');

  const applyPreset = (type: 'small' | 'medium' | 'enterprise') => {
    setPresetProfile(type);
    if (type === 'small') {
      setChatsPerDay(120);
      setTeamMembers(1);
      setAvgOrderValue(220000);
    } else if (type === 'medium') {
      setChatsPerDay(400);
      setTeamMembers(4);
      setAvgOrderValue(380000);
    } else if (type === 'enterprise') {
      setChatsPerDay(1200);
      setTeamMembers(10);
      setAvgOrderValue(750000);
    }
  };

  // Dynamic Packages from DB
  const [packages, setPackages] = useState<PackageInfo[]>([]);

  useEffect(() => {
    PaymentService.getPackages()
      .then((pkgs) => {
        if (pkgs && Array.isArray(pkgs)) {
          setPackages(pkgs);
        }
      })
      .catch((err) => {
        console.error('Failed to load packages for landing page', err);
      });
  }, []);

  // ROI Calculations
  const hoursSaved = Math.round(chatsPerDay * 0.08 * 30);
  const costSavedNum = Math.round(teamMembers * 7500000 * 0.45);
  const extraOrders = Math.round(chatsPerDay * 30 * 0.06);
  const extraRevenueNum = Math.round(extraOrders * avgOrderValue);
  const totalBenefitNum = costSavedNum + Math.round(extraRevenueNum * 0.25);
  const roiMultiple = (totalBenefitNum / 499000).toFixed(1);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 font-sans relative overflow-x-hidden transition-colors duration-200 selection:bg-primary/20 selection:text-primary">
      
      {/* ================= MINIMAL PRELOADER ================= */}

      {/* ================= CLEAN BACKGROUND MESH & FLOW WAVE ================= */}
      <LandingBackground />

      {/* ================= FLOATING TOP NAVIGATION ================= */}
      <LandingHeader isLandingPage={true} />

      {/* ================= SECTION 1: FULLSCREEN CLEAN SAAS HERO ================= */}
      <section className="relative z-20 min-h-screen flex flex-col items-center justify-between pt-[calc(var(--banner-top-offset,0px)+90px)] pb-6 px-4 sm:px-6 max-w-[1240px] mx-auto text-center">

        <div className="my-auto flex flex-col items-center gap-7 w-full">
          {/* Tagline Announcement Capsule */}
          <div style={{ animationDelay: '0.05s' }} className="hero-rise inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-xs backdrop-blur-md hover:border-primary/40 transition-colors">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>ViChat 2.0 — Nền tảng Omnichannel CRM &amp; AI Assistant cho SME Việt</span>
            <ArrowRight className="w-3 h-3 text-primary" />
          </div>

          {/* Main Headline & Subtitle */}
          <div className="max-w-4xl mx-auto space-y-4">
            <h1
              style={{ animationDelay: '0.15s' }}
              className="hero-rise font-semibold text-3xl sm:text-5xl md:text-6xl leading-[1.18] tracking-tight text-slate-900 dark:text-white"
            >
              Hộp thư bán hàng đa kênh &amp;{' '}
              <span className="text-primary dark:text-primary-400">Trợ lý AI tự động chốt đơn 24/7</span>
            </h1>

            <p style={{ animationDelay: '0.3s' }} className="hero-rise text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Hợp nhất Zalo Cá Nhân, Zalo OA, Fanpage, Shopee, TikTok &amp; Telegram về một giao diện duy nhất. Tích hợp Trợ lý AI tư vấn theo catalog shop, phản hồi &lt;0.5s và bộ giáp <strong className="text-slate-900 dark:text-white font-semibold">Anti-ban bảo vệ an toàn 100% tài khoản</strong>.
            </p>
          </div>

          {/* CTA Buttons */}
          <div style={{ animationDelay: '0.45s' }} className="hero-rise flex items-center gap-3.5 flex-wrap justify-center pt-2">
            <MagneticWrapper strength={0.3}>
              <Button asChild size="lg" className="rounded-full bg-primary hover:bg-primary/90 text-white font-semibold text-sm px-8 h-12 shadow-lg shadow-primary/25 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]">
                <Link href={isLoggedIn ? '/dashboard' : '/register'} className="flex items-center gap-2">
                  <span className="when-guest">Bắt đầu dùng thử 30 ngày</span>
                  <span className="when-auth">Vào Dashboard quản trị</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </MagneticWrapper>

            <MagneticWrapper strength={0.3}>
              <Button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(
                      new CustomEvent('open-demo-booking', {
                        detail: { source: 'hero_live_demo_button' },
                      }),
                    );
                  }
                }}
                variant="outline"
                size="lg"
                className="rounded-full border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold text-sm px-6 h-12 gap-2 shadow-xs cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-[0.98]"
              >
                <Play className="w-3.5 h-3.5 text-primary fill-primary" />
                <span>Đăng ký nhận Demo 1-1</span>
              </Button>
            </MagneticWrapper>
          </div>

          {/* Platform Sync Ribbon */}
          <div className="flex items-center justify-center gap-3 sm:gap-4 pt-3 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đồng bộ thời gian thực từ:
            </span>
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap justify-center">
              {[
                { id: 'zalo', name: 'Zalo' },
                { id: 'facebook', name: 'Facebook' },
                { id: 'instagram', name: 'Instagram' },
                { id: 'shopee', name: 'Shopee' },
                { id: 'telegram', name: 'Telegram' },
                { id: 'tiktok', name: 'TikTok' },
              ].map((platform) => (
                <div
                  key={platform.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-primary/40 hover:shadow-sm transition-all duration-200 cursor-pointer group"
                >
                  <PlatformLogo platform={platform.id} size="xs" className="group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors">
                    {platform.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subtle Scroll Down Prompt */}
        <a
          href="#features"
          className="pb-2 flex flex-col items-center gap-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors select-none no-underline group"
        >
          <span className="text-[11px] font-medium tracking-wide">Cuộn xuống để khám phá</span>
          <ChevronDown className="w-4 h-4 animate-bounce text-primary" />
        </a>
      </section>

      {/* ================= SECTION 2: METRICS & SOCIAL PROOF RIBBON ================= */}
      <section className="w-full border-y border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 py-10 relative z-20">
        <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-1">
            <div className="font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">500+</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Doanh nghiệp &amp; chủ shop tin dùng</div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">1.5M+</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tin nhắn xử lý đa kênh mỗi tháng</div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-3xl sm:text-4xl tracking-tight text-primary">0.5s</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tốc độ phản hồi Trợ lý AI</div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-3xl sm:text-4xl tracking-tight text-emerald-600 dark:text-emerald-400">100%</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">An toàn thuật toán Anti-ban Zalo</div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: BENTO FEATURES (VISUAL-RICH & MINIMAL TEXT) ================= */}
      <section id="features" className="py-20 px-4 sm:px-6 max-w-[1240px] mx-auto flex flex-col gap-10 relative z-20">
        <div className="text-center flex flex-col gap-2.5 max-w-[620px] mx-auto">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 text-xs font-semibold py-1 px-3">
            Hệ sinh thái giải pháp
          </Badge>
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
            <TextReveal
              text="Mọi công cụ để bán hàng & tự động hóa đa kênh"
              highlightWords={['bán', 'hàng', '&', 'tự', 'động', 'hóa']}
              highlightClassName="text-primary dark:text-primary-400"
            />
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Thiết kế tối ưu cho các chủ shop bán lẻ, thương hiệu D2C và đội ngũ tư vấn viên chuyên nghiệp tại Việt Nam.
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Card 1: Hộp thư Đa kênh (Span 7) */}
          <SpotlightCard
            className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm group hover:border-primary/40 flex flex-col justify-between"
            spotlightColor="rgba(124, 58, 237, 0.12)"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <PlatformLogo platform="zalo" size="sm" />
                <PlatformLogo platform="facebook" size="sm" />
                <PlatformLogo platform="instagram" size="sm" />
                <PlatformLogo platform="shopee" size="sm" />
                <PlatformLogo platform="telegram" size="sm" />
                <PlatformLogo platform="tiktok" size="sm" />
              </div>
              <h3 className="font-semibold text-xl sm:text-2xl text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                Hộp Thư Hội Thoại Hợp Nhất Đa Kênh
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Gom trọn vẹn Zalo Cá Nhân, Fanpage, Shopee, TikTok &amp; Telegram về một nơi. Tự động chia việc Round-Robin không lo sót tin.
              </p>
            </div>
            
            {/* Visual Mini Pipeline */}
            <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Chia việc tự động cho tư vấn viên</span>
              </div>
              <Badge className="bg-primary text-white font-semibold text-[11px]">Round-Robin ✓</Badge>
            </div>
          </SpotlightCard>

          {/* Card 2: Trợ lý AI Persona (Span 5) */}
          <SpotlightCard
            className="md:col-span-5 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm group hover:border-primary/40 flex flex-col justify-between"
            spotlightColor="rgba(168, 85, 247, 0.15)"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-xl text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                Trợ Lý AI Persona 24/7
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                AI tự học catalog sản phẩm, hiểu tâm lý mua sắm và tự động chốt đơn kể cả khi bạn đang ngủ.
              </p>
            </div>
            <div className="mt-5">
              <Badge variant="outline" className="px-3 py-1 bg-primary/10 text-primary border-primary/30 text-xs font-semibold">
                Claude 3.5 Sonnet &amp; GPT-4o Hybrid
              </Badge>
            </div>
          </SpotlightCard>

          {/* Card 3: Bộ Giáp Anti-ban (Span 5) */}
          <SpotlightCard
            className="md:col-span-5 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm group hover:border-emerald-500/40 flex flex-col justify-between"
            spotlightColor="rgba(16, 185, 129, 0.14)"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-xl text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Bộ Giáp Anti-ban Zalo Độc Quyền
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học và trộn nội dung Spin-text bảo vệ an toàn 100%.
              </p>
            </div>
            <div className="mt-5 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
              <div>✓ Giãn cách ngẫu nhiên 3s – 15s</div>
              <div>✓ Nghỉ đêm sinh học chống quét spam</div>
            </div>
          </SpotlightCard>

          {/* Card 4: CRM & Google Sheets (Span 7) */}
          <SpotlightCard
            className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm group hover:border-primary/40 flex flex-col justify-between"
            spotlightColor="rgba(99, 102, 241, 0.12)"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-xl sm:text-2xl text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                Tự Động Đẩy Đơn Google Sheets &amp; CRM
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Tự động bóc tách tên, số điện thoại, địa chỉ nhận hàng trong chat và đẩy dữ liệu về Google Sheets / POS chỉ trong 0.5s.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-xs text-slate-900 dark:text-white">Google Sheets Realtime</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Cập nhật đơn tức thì không cần code</div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-xs text-slate-900 dark:text-white">Webhook API POST JSON</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Tích hợp ERP, KiotViet, Sapo linh hoạt</div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 4: HOW IT WORKS (3 SIMPLE STEPS) ================= */}
      <section id="deepdive" className="w-full bg-white dark:bg-slate-900/80 border-y border-slate-200/90 dark:border-slate-800 py-20 px-4 sm:px-6 relative z-20">
        <div className="max-w-[1240px] mx-auto flex flex-col gap-10">
          <div className="text-center flex flex-col gap-2.5 max-w-[620px] mx-auto">
            <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 text-xs font-semibold py-1 px-3">
              Quy trình tinh gọn
            </Badge>
            <h2 className="font-semibold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
              <TextReveal
                text="Bắt đầu vận hành chỉ sau 3 bước đơn giản"
                highlightWords={['3', 'bước', 'đơn', 'giản']}
                highlightClassName="text-primary dark:text-primary-400"
              />
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Không cần cài đặt phức tạp, sẵn sàng tiếp nhận khách hàng ngay trong ngày.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SpotlightCard className="p-6 sm:p-7 rounded-3xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-sm">
                01
              </div>
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Kết Nối Đa Kênh Trong 30s</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Quét mã QR Zalo cá nhân, kết nối Zalo OA, Fanpage hoặc Telegram Bot chỉ với 1 chạm. Dữ liệu tin nhắn được đồng bộ an toàn.
              </p>
            </SpotlightCard>

            <SpotlightCard className="p-6 sm:p-7 rounded-3xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-sm">
                02
              </div>
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Nạp Bảng Giá &amp; Catalog</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Dán bảng giá, tài liệu sản phẩm hoặc link web. AI tự trích xuất thông tin và học cách tư vấn theo phong cách của shop.
              </p>
            </SpotlightCard>

            <SpotlightCard className="p-6 sm:p-7 rounded-3xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-sm">
                03
              </div>
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Tự Động Bán Hàng &amp; Đẩy Đơn</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Trợ lý AI tự động trực chat 24/7, phản hồi &lt;0.5s, tạo đơn tự động và cập nhật dữ liệu về Google Sheets tức thì.
              </p>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* ================= SECTION 5: REDESIGNED CLEAN ROI CALCULATOR ================= */}
      <section id="roi" className="w-full py-24 px-4 sm:px-6 relative z-20 scroll-mt-28">
        <div className="max-w-[1140px] mx-auto flex flex-col gap-8">
          
          {/* Section Header with Generous Spacing */}
          <div className="text-center flex flex-col gap-2.5 max-w-[650px] mx-auto">
            <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 text-xs font-semibold py-1 px-3">
              Đo lường hiệu quả kinh doanh
            </Badge>
            <h2 className="font-semibold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
              <TextReveal
                text="Tiết kiệm chi phí & Tăng trưởng doanh số"
                highlightWords={['Tiết', 'kiệm', 'chi', 'phí', '&', 'Tăng', 'trưởng']}
                highlightClassName="text-primary dark:text-primary-400"
              />
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Kéo thanh trượt để tính toán ngay mức lương tiết kiệm và số đơn hàng chốt thêm mỗi tháng.
            </p>
          </div>

          {/* Minimalist Preset Chips */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mr-1">Quy mô mẫu:</span>
            <button
              type="button"
              onClick={() => applyPreset('small')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                presetProfile === 'small'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              Shop Nhỏ (120 tin · 1 NV)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('medium')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                presetProfile === 'medium'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              SME Đa Kênh (400 tin · 4 NV)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('enterprise')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                presetProfile === 'enterprise'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              Doanh Nghiệp (1.200 tin · 10 NV)
            </button>
          </div>

          {/* Clean 2-Column Calculator Box */}
          <SpotlightCard
            className="p-6 sm:p-9 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl"
            spotlightColor="rgba(124, 58, 237, 0.12)"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch w-full">
              
              {/* Left Column: Sliders */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                      1. Thông số vận hành của shop
                    </span>
                    <span className="text-xs text-slate-400 font-mono">Real-time</span>
                  </div>

                  {/* Slider 1: Chats Per Day */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-primary" /> Tin nhắn khách hỏi / ngày
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {chatsPerDay.toLocaleString('vi-VN')} tin
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={2500}
                      step={50}
                      value={chatsPerDay}
                      onChange={(e) => setChatsPerDay(Number(e.target.value))}
                      className="w-full h-2 rounded-full accent-primary bg-slate-200 dark:bg-slate-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10.5px] text-slate-400 font-mono">
                      <span>50 tin</span>
                      <span>1,250 tin</span>
                      <span>2,500 tin</span>
                    </div>
                  </div>

                  {/* Slider 2: Team Members */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-primary" /> Nhân sự trực chat
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {teamMembers} nhân sự
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={1}
                      value={teamMembers}
                      onChange={(e) => setTeamMembers(Number(e.target.value))}
                      className="w-full h-2 rounded-full accent-primary bg-slate-200 dark:bg-slate-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10.5px] text-slate-400 font-mono">
                      <span>1 người</span>
                      <span>10 người</span>
                      <span>20 người</span>
                    </div>
                  </div>

                  {/* Slider 3: Average Order Value */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <ShoppingCart className="w-3.5 h-3.5 text-primary" /> Giá trị trung bình 1 đơn
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {avgOrderValue.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                    <input
                      type="range"
                      min={100000}
                      max={2000000}
                      step={50000}
                      value={avgOrderValue}
                      onChange={(e) => setAvgOrderValue(Number(e.target.value))}
                      className="w-full h-2 rounded-full accent-primary bg-slate-200 dark:bg-slate-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10.5px] text-slate-400 font-mono">
                      <span>100.000đ</span>
                      <span>1.000.000đ</span>
                      <span>2.000.000đ</span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  💡 <em>Trợ lý AI phản hồi &lt;0.5s giúp tăng 6% tỷ lệ chốt đơn và giảm 45% khối lượng công việc trực chat.</em>
                </div>
              </div>

              {/* Right Column: Clean Calculated Results */}
              <div className="lg:col-span-6 p-6 sm:p-7 rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider font-mono">
                      2. Giá trị nhận lại ước tính
                    </span>
                    <Badge className="bg-emerald-600 text-white font-mono text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                      ROI Gấp {roiMultiple}x chi phí
                    </Badge>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-bold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
                      +{totalBenefitNum.toLocaleString('vi-VN')}đ
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">/ tháng</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Gồm <strong>{costSavedNum.toLocaleString('vi-VN')}đ</strong> chi phí lương nhân sự được tối ưu hóa + <strong>{Math.round(extraRevenueNum * 0.25).toLocaleString('vi-VN')}đ</strong> lợi nhuận từ đơn hàng chốt thêm.
                  </p>
                </div>

                {/* 4 Metric Cards Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" /> Tốc độ phản hồi
                    </div>
                    <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white">
                      &lt; 0.5 giây
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold">Tăng 98% tốc độ</div>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-primary" /> Tiết kiệm thời gian
                    </div>
                    <div className="text-base sm:text-lg font-bold font-mono text-primary">
                      {hoursSaved.toLocaleString('vi-VN')}h / tháng
                    </div>
                    <div className="text-[10px] text-slate-500">~{(hoursSaved / 160).toFixed(1)} nhân sự</div>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Tối ưu chi phí lương
                    </div>
                    <div className="text-base sm:text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {costSavedNum.toLocaleString('vi-VN')}đ
                    </div>
                    <div className="text-[10px] text-slate-500">Giảm 45% tải việc</div>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <ShoppingCart className="w-3.5 h-3.5 text-sky-500" /> Đơn chốt thêm
                    </div>
                    <div className="text-base sm:text-lg font-bold font-mono text-sky-600 dark:text-sky-400">
                      +{extraOrders} đơn
                    </div>
                    <div className="text-[10px] text-slate-500">+{((extraRevenueNum) / 1000000).toFixed(1)}tr doanh số</div>
                  </div>
                </div>

                {/* Direct Action Button */}
                <Button asChild className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs h-11 shadow-md cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]">
                  <Link href={isLoggedIn ? '/dashboard' : '/register'} className="flex items-center justify-center gap-2">
                    <span className="when-guest">Dùng thử 30 ngày để đạt mức ROI này</span>
                    <span className="when-auth">Vào Dashboard quản trị</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 6: PRICING SECTION ================= */}
      <section id="pricing" className="py-20 px-4 sm:px-6 max-w-[1180px] mx-auto flex flex-col gap-10 relative z-20 scroll-mt-28">
        <div className="text-center flex flex-col gap-2.5 max-w-[580px] mx-auto">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 text-xs font-semibold py-1 px-3">
            Bảng giá minh bạch
          </Badge>
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
            <TextReveal
              text="Bảng giá linh hoạt cho mọi quy mô doanh nghiệp"
              highlightWords={['linh', 'hoạt', 'cho', 'mọi', 'quy', 'mô']}
              highlightClassName="text-primary dark:text-primary-400"
            />
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Dùng thử đầy đủ tính năng trong 30 ngày hoàn toàn miễn phí, không yêu cầu thẻ tín dụng.
          </p>
        </div>

        {/* Dynamic packages calculation */}
        {(() => {
          const freePkg = packages.find((p) => p.name === 'free');
          const proPkg = packages.find((p) => p.name === 'pro');
          const enterprisePkg = packages.find((p) => p.name === 'enterprise');

          const proPriceText = proPkg
            ? `${proPkg.priceMonthly.toLocaleString('vi-VN')}đ`
            : '499.000đ';
          const freePriceText = freePkg
            ? `${freePkg.priceMonthly.toLocaleString('vi-VN')}đ`
            : '0đ';
          const enterprisePriceText = enterprisePkg && enterprisePkg.priceMonthly > 0
            ? `${enterprisePkg.priceMonthly.toLocaleString('vi-VN')}đ`
            : 'Liên hệ';

          const fmtQuota = (n: number | undefined, fallback: string): string => {
            if (n === undefined) return fallback;
            if (n === -1) return 'Không giới hạn';
            if (n === 0) return 'Không hỗ trợ';
            return n.toLocaleString('vi-VN');
          };

          const totalChannels = (p: PackageInfo | undefined) => {
            if (!p) return '—';
            const zalo = p.maxZaloAccounts > 0 ? p.maxZaloAccounts : 0;
            const fb = (p.maxFacebookAccounts ?? 0) > 0 ? (p.maxFacebookAccounts ?? 0) : 0;
            const tg = (p.maxTelegramAccounts ?? 0) > 0 ? (p.maxTelegramAccounts ?? 0) : 0;
            const tt = (p.maxTiktokAccounts ?? 0) > 0 ? (p.maxTiktokAccounts ?? 0) : 0;
            if (zalo === -1 || fb === -1 || tg === -1 || tt === -1) return 'Không giới hạn';
            return String(zalo + fb + tg + tt);
          };

          const antibanLabel = (p: PackageInfo | undefined) => {
            const level = (p?.featureFlags as Record<string, unknown> | undefined)?.antiban;
            if (level === 'advanced') return 'Adaptive 24/7';
            if (level === 'basic') return 'Cơ bản';
            return 'Không hỗ trợ';
          };

          const aiEnabled = (p: PackageInfo | undefined) => {
            return Boolean((p?.featureFlags as Record<string, unknown> | undefined)?.ai);
          };

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* Plan 1: Free */}
              <SpotlightCard
                className="p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 flex flex-col justify-between"
                spotlightColor="rgba(148, 163, 184, 0.12)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Gói Miễn Phí</h3>
                    <p className="text-xs text-slate-500 mt-1">Trải nghiệm cá nhân</p>
                  </div>
                  <div className="font-bold text-3xl text-slate-900 dark:text-white font-mono">
                    {freePriceText} <span className="text-xs font-normal text-slate-500 font-sans">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2">✓ {totalChannels(freePkg)} kênh kết nối (Zalo / FB / Telegram)</li>
                    <li className="flex items-center gap-2">✓ Hộp thư hội thoại đa kênh</li>
                    <li className="flex items-center gap-2">
                      ✓ {aiEnabled(freePkg) ? `${fmtQuota(freePkg?.aiMonthlyQuota, '100')} tin nhắn AI / tháng` : 'Không hỗ trợ Trợ lý AI'}
                    </li>
                    <li className="flex items-center gap-2">✓ Anti-ban: {antibanLabel(freePkg)}</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-semibold text-xs h-10 mt-6 border-slate-200 dark:border-slate-800">
                  <Link href="/register">Đăng ký miễn phí</Link>
                </Button>
              </SpotlightCard>

              {/* Plan 2: PRO (Featured) */}
              <SpotlightCard
                className="p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-primary relative shadow-xl shadow-primary/10 flex flex-col justify-between"
                spotlightColor="rgba(124, 58, 237, 0.2)"
              >
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-semibold uppercase tracking-wider px-3 py-0.5 shadow-xs">
                  Phổ biến nhất
                </Badge>
                <div className="space-y-4 pt-1">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Gói PRO Doanh Nghiệp</h3>
                    <p className="text-xs text-primary font-semibold mt-1">Tăng trưởng doanh số nhanh</p>
                  </div>
                  <div className="font-bold text-3xl text-slate-900 dark:text-white font-mono">
                    {proPriceText} <span className="text-xs font-normal text-slate-500 font-sans">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-2.5 text-xs text-slate-800 dark:text-slate-200 font-medium">
                    <li className="flex items-center gap-2">
                      ✓ {totalChannels(proPkg)} kênh kết nối (Zalo / FB / Telegram / Shopee)
                    </li>
                    <li className="flex items-center gap-2">✓ Không giới hạn hội thoại khách hàng</li>
                    <li className="flex items-center gap-2">
                      ✓ {aiEnabled(proPkg) ? `${fmtQuota(proPkg?.aiMonthlyQuota, '5.000')} tin nhắn Trợ lý AI Persona / tháng` : 'Không hỗ trợ Trợ lý AI'}
                    </li>
                    <li className="flex items-center gap-2">
                      ✓ Thuật toán Anti-ban: {antibanLabel(proPkg)}
                    </li>
                    <li className="flex items-center gap-2">✓ Đẩy đơn tự động Google Sheets &amp; CRM</li>
                  </ul>
                </div>
                <Button asChild className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs h-11 shadow-md shadow-primary/25 mt-6">
                  <Link href={isLoggedIn ? '/dashboard/settings/payment?upgrade=pro' : '/login?redirect=/dashboard/settings/payment?upgrade=pro'}>
                    <span className="when-guest">Dùng thử PRO 30 ngày</span>
                    <span className="when-auth">Nâng cấp PRO ngay</span>
                  </Link>
                </Button>
              </SpotlightCard>

              {/* Plan 3: Enterprise */}
              <SpotlightCard
                className="p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 flex flex-col justify-between"
                spotlightColor="rgba(56, 189, 248, 0.12)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Gói Enterprise</h3>
                    <p className="text-xs text-slate-500 mt-1">Doanh nghiệp quy mô lớn</p>
                  </div>
                  <div className="font-bold text-3xl text-slate-900 dark:text-white font-mono">
                    {enterprisePriceText} <span className="text-xs font-normal text-slate-500 font-sans">/ tùy chỉnh</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2">✓ {totalChannels(enterprisePkg)} kênh kết nối đa nền tảng</li>
                    <li className="flex items-center gap-2">✓ AI Custom Model học dữ liệu riêng</li>
                    <li className="flex items-center gap-2">✓ Hỗ trợ kỹ thuật 1:1 chuyên biệt</li>
                    <li className="flex items-center gap-2">✓ Cam kết SLA 99.9% Uptime</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-semibold text-xs h-10 mt-6 border-slate-200 dark:border-slate-800">
                  <Link href="/register">Liên hệ tư vấn</Link>
                </Button>
              </SpotlightCard>
            </div>
          );
        })()}
      </section>

      {/* ================= SECTION 7: FAQ (CLEAN ACCORDION) ================= */}
      <section id="faq" className="w-full bg-slate-100/50 dark:bg-slate-900/40 border-y border-slate-200/80 dark:border-slate-800 py-20 px-4 sm:px-6 relative z-20 scroll-mt-28">
        <div className="max-w-[800px] mx-auto flex flex-col gap-8">
          <div className="text-center flex flex-col gap-2">
            <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 text-xs font-semibold py-1 px-3">
              Giải đáp thắc mắc
            </Badge>
            <h2 className="font-semibold text-3xl tracking-tight text-slate-900 dark:text-white">
              <TextReveal
                text="Câu hỏi thường gặp"
                highlightWords={['thường', 'gặp']}
                highlightClassName="text-primary dark:text-primary-400"
              />
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQS.map((faq, idx) => {
              const isOpen = faqOpen === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setFaqOpen(isOpen ? null : idx)}
                  className={`p-5 rounded-2xl cursor-pointer border transition-all ${
                    isOpen
                      ? 'border-primary/40 bg-white dark:bg-slate-900 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white m-0">{faq.q}</h3>
                    <span className="shrink-0 font-bold text-base text-slate-400">
                      {isOpen ? '−' : '+'}
                    </span>
                  </div>
                  {isOpen && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 m-0">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= SECTION 8: HIGH-IMPACT FINAL CTA BANNER ================= */}
      <section className="py-20 px-4 sm:px-6 max-w-[1240px] mx-auto w-full relative z-20">
        <SpotlightCard
          className="relative overflow-hidden rounded-[32px] p-9 sm:p-14 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 border border-slate-800 shadow-2xl text-white"
          spotlightColor="rgba(124, 58, 237, 0.25)"
        >
          {/* Subtle Ambient Radial Glows */}
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-primary/25 rounded-full blur-[90px] pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-sky-500/15 rounded-full blur-[90px] pointer-events-none" />

          <div className="max-w-[700px] mx-auto flex flex-col items-center gap-6 relative z-10">
            {/* Pill Tag */}
            <Badge className="bg-primary/20 border border-primary/40 text-sky-200 text-xs font-semibold gap-1.5 px-3.5 py-1 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              Khởi tạo ngay trong 30 giây · Không cần thẻ tín dụng
            </Badge>

            {/* Main Title */}
            <h2 className="font-semibold text-3xl sm:text-4xl md:text-5xl tracking-tight text-white leading-tight m-0">
              <TextReveal
                text="Sẵn sàng bứt phá doanh số bán hàng cùng ViChat ?"
                highlightWords={['ViChat', '?']}
                highlightClassName="text-primary-300"
              />
            </h2>

            {/* Description */}
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed m-0 max-w-[560px]">
              Đăng ký dùng thử 30 ngày đầy đủ tính năng PRO hoàn toàn miễn phí. Gom trọn vẹn Zalo, Facebook, Shopee, TikTok &amp; Telegram về một nơi.
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-3.5 flex-wrap justify-center pt-2">
              <MagneticWrapper strength={0.3}>
                <Button asChild size="lg" className="rounded-full bg-primary hover:bg-primary/90 text-white font-semibold text-sm px-8 h-12 shadow-xl shadow-primary/30 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-95">
                  <Link href="/register" className="flex items-center gap-2">
                    <span>Bắt đầu dùng thử miễn phí 30 ngày</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </MagneticWrapper>

              <MagneticWrapper strength={0.3}>
                <Button asChild variant="outline" size="lg" className="rounded-full border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-semibold text-sm px-6 h-12 cursor-pointer transition-all">
                  <a href="#pricing">
                    <span>Xem chi tiết bảng giá</span>
                  </a>
                </Button>
              </MagneticWrapper>
            </div>

            {/* Trust Points */}
            <div className="flex items-center justify-center gap-6 pt-3 flex-wrap text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Check className="w-4 h-4 text-emerald-400" /> Thiết lập trong 2 phút
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <Check className="w-4 h-4 text-emerald-400" /> Không cần thẻ ngân hàng
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <Check className="w-4 h-4 text-emerald-400" /> Bảo vệ 100% Anti-ban
              </span>
            </div>
          </div>
        </SpotlightCard>
      </section>

      {/* ================= SECTION 9: ENTERPRISE FOOTER ================= */}
      <LandingFooter isLandingPage={true} />
    </div>
  );
}

'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import { PaymentService, PackageInfo } from '@/services/payment.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  LayoutDashboard, ArrowRight, Sparkles, Bot, Zap, ShieldCheck,
  CheckCircle2, Users, Send, MessageSquare, BarChart3, Globe,
  Cpu, TrendingUp, Star, ChevronRight, ChevronDown, Check, Play, Lock, RefreshCw,
  Layers, MousePointer, Phone, Mail, MapPin, ShoppingCart, Clock,
  Menu, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PlatformLogo from '@/components/common/PlatformLogo';
import Preloader from '@/components/animations/Preloader';
import MagneticWrapper from '@/components/animations/MagneticWrapper';
import TextReveal from '@/components/animations/TextReveal';

// ================= SPOTLIGHT CARD COMPONENT =================
function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(99, 102, 241, 0.16)',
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
      {/* Dynamic Cursor Spotlight Radial Overlay */}
      {isHovered && coords && (
        <div
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-100 transition-opacity duration-300 z-10"
          style={{
            background: `radial-gradient(400px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 80%)`,
          }}
        />
      )}
      <div className="relative z-20 h-full w-full">{children}</div>
    </div>
  );
}

// ================= AUTHENTIC PLATFORM LOGO HELPERS =================
function ZaloBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return <PlatformLogo platform="zalo" size="sm" className={className} />;
}

function FacebookBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return <PlatformLogo platform="facebook" size="sm" className={className} />;
}

function TelegramBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return <PlatformLogo platform="telegram" size="sm" className={className} />;
}

// ================= PLATFORM CONVERSATIONS DATA =================
const CONVERSATIONS = [
  {
    id: 'conv-1',
    channel: 'zalo',
    channelName: 'Zalo Cá Nhân & OA',
    customerName: 'Chị Lan Hương',
    customerAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80',
    time: 'Vừa xong',
    productName: 'Khóa cửa vân tay thông minh SP001',
    productPrice: '1.850.000đ',
    originalPrice: '2.200.000đ',
    customerMsg: 'Shop ơi, mẫu khóa vân tay SP001 có chống nước không và bảo hành bao lâu ạ?',
    aiReply: 'Dạ chào Chị Lan! Khóa SP001 đạt chuẩn chống nước IP68, bảo hành 24 tháng chính hãng tận nhà ạ. Hôm nay bên em đang có ưu đãi 1.850.000đ kèm tặng miễn phí công lắp đặt. Em gửi Chị ảnh thực tế nhé!',
    phone: '0908 123 456',
    orderTotal: '1.850.000đ',
  },
  {
    id: 'conv-2',
    channel: 'facebook',
    channelName: 'Facebook Fanpage',
    customerName: 'Anh Quốc Tuấn',
    customerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    time: '2 phút trước',
    productName: 'Két sắt Việt Tiệp điện tử chống cháy K45',
    productPrice: '3.450.000đ',
    originalPrice: '3.900.000đ',
    customerMsg: 'Két sắt K45 còn hàng giao ngay trong ngày ở Hà Nội không shop?',
    aiReply: 'Dạ chào Anh Tuấn! Két sắt K45 chống cháy 1200°C bên em sẵn hàng tại kho Hà Nội, giao hỏa tốc trong 2 giờ ạ. Giá chỉ 3.450.000đ miễn phí vận chuyển tận phòng ạ!',
    phone: '0912 345 678',
    orderTotal: '3.450.000đ',
  },
  {
    id: 'conv-3',
    channel: 'telegram',
    channelName: 'Telegram Bot & Group',
    customerName: 'Đại Lý VIP Minh Thư',
    customerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    time: '5 phút trước',
    productName: 'Combo 50 Áo thun Oversize Unisex',
    productPrice: '4.250.000đ',
    originalPrice: '5.000.000đ',
    customerMsg: 'Shop gửi báo giá sỉ 50 áo oversize cho mình qua Telegram với ạ!',
    aiReply: 'Dạ chào Minh Thư! Giá sỉ 50 áo là 85k/áo (tổng 4.250.000đ), chất cotton 100% 250gsm. Em đã tạo đơn hàng sỉ tự động và gửi file xác nhận đơn qua Telegram cho bạn rồi nhé!',
    phone: '0935 999 888',
    orderTotal: '4.250.000đ',
  },
];

// ================= FAQS DATA =================
const FAQS = [
  {
    q: 'ViChat có bảo vệ tài khoản Zalo cá nhân khỏi bị khóa không (Anti-ban)?',
    a: 'Có! ViChat tích hợp bộ thuật toán Anti-ban độc quyền: tự động điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học, giới hạn dồn tin và cảnh báo sớm giúp tài khoản Zalo của bạn luôn an toàn.',
  },
  {
    q: 'Tôi có cần biết lập trình để huấn luyện Trợ lý AI không?',
    a: 'Hoàn toàn không! Bạn chỉ cần dán bảng giá, catalog sản phẩm hoặc tài liệu hướng dẫn vào trình soạn Persona. AI của ViChat (hỗ trợ Claude 3.5 & GPT-4o) sẽ tự động học và tư vấn khách hàng chuẩn xác theo phong cách của shop.',
  },
  {
    q: 'ViChat có hỗ trợ đẩy đơn hàng về CRM hoặc Google Sheets không?',
    a: 'Có sẵn 100%! Mỗi khi chốt đơn từ đoạn chat, hệ thống tự động trích xuất Tên, SĐT, Địa chỉ và đẩy dữ liệu về Google Sheets hoặc Webhook API của CRM/ERP chỉ trong 0.5 giây.',
  },
  {
    q: 'Thời gian dùng thử miễn phí như thế nào?',
    a: 'Bạn được trải nghiệm toàn bộ tính năng của gói PRO Doanh Nghiệp trong 30 ngày hoàn toàn miễn phí mà không cần nhập thẻ tín dụng.',
  },
];

export default function ViChatLandingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featuresDropdownOpen, setFeaturesDropdownOpen] = useState(false);
  const [selectedConv, setSelectedConv] = useState('conv-1');
  const [aiThinking, setAiThinking] = useState(false);
  const [showOrderToast, setShowOrderToast] = useState(true);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  // Global Interactive Mouse Pointer Position State
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const [isMouseActive, setIsMouseActive] = useState(false);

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
    setIsLoggedIn(AuthService.isAuthenticated());

    PaymentService.getPackages()
      .then((pkgs) => {
        if (pkgs && Array.isArray(pkgs)) {
          setPackages(pkgs);
        }
      })
      .catch((err) => {
        console.error('Failed to load packages for landing page', err);
      });

    const handleGlobalMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      if (!isMouseActive) setIsMouseActive(true);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    return () => window.removeEventListener('mousemove', handleGlobalMouseMove);
  }, [isMouseActive]);

  const selectConv = (id: string) => {
    setSelectedConv(id);
    setAiThinking(true);
    setShowOrderToast(false);
    setTimeout(() => {
      setAiThinking(false);
      setShowOrderToast(true);
    }, 450);
  };

  const activeConv = CONVERSATIONS.find((c) => c.id === selectedConv) || CONVERSATIONS[0];

  // Comprehensive ROI Calculations
  const hoursSaved = Math.round(chatsPerDay * 0.08 * 30);
  const costSavedNum = Math.round(teamMembers * 7500000 * 0.45);
  const extraOrders = Math.round(chatsPerDay * 30 * 0.06);
  const extraRevenueNum = Math.round(extraOrders * avgOrderValue);
  const totalBenefitNum = costSavedNum + Math.round(extraRevenueNum * 0.25);
  const roiMultiple = (totalBenefitNum / 499000).toFixed(1);

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans relative overflow-x-hidden transition-colors duration-200">
      
      {/* ================= MINIMAL PRELOADER ================= */}
      <Preloader />

      {/* ================= INTERACTIVE CURSOR AMBIENT SPOTLIGHT ================= */}
      {isMouseActive && (
        <div
          className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300"
          style={{
            background: `radial-gradient(550px circle at ${mousePos.x}px ${mousePos.y}px, rgba(99, 102, 241, 0.1), rgba(56, 189, 248, 0.04), transparent 75%)`,
          }}
        />
      )}

      {/* Background Decorative Mesh Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[150px]" />
        <div className="absolute top-1/2 -right-40 w-[550px] h-[550px] bg-sky-500/10 rounded-full blur-[150px]" />
        <div className="absolute -bottom-40 left-1/3 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:28px_28px]" />
      </div>

      <style jsx global>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>

      {/* ================= FLOATING TOP NAVIGATION ================= */}
      <div className="fixed top-[calc(var(--banner-top-offset,0px)+16px)] inset-x-0 z-40 flex justify-center px-4 pointer-events-none transition-all duration-300">
        <header className="pointer-events-auto max-w-[980px] w-full bg-background/90 dark:bg-slate-900/90 backdrop-blur-xl border border-border rounded-full shadow-lg shadow-primary/5 px-4 sm:px-6 h-14 flex items-center justify-between transition-all">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 no-underline group shrink-0">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src="/images/logo-vichat-Photoroom.png"
                alt="ViChat Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-semibold text-[15px] sm:text-[16px] tracking-normal text-foreground">
              ViChat
            </span>
            <span className="text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              v2.0
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-muted-foreground">
            {/* Dropdown: Tính năng & AI */}
            <div
              className="relative"
              onMouseEnter={() => setFeaturesDropdownOpen(true)}
              onMouseLeave={() => setFeaturesDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setFeaturesDropdownOpen(!featuresDropdownOpen)}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  featuresDropdownOpen
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>Tính năng & AI</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    featuresDropdownOpen ? 'rotate-180 text-primary' : 'text-muted-foreground'
                  }`}
                />
              </button>

              {/* Mega-menu Popup Panel */}
              {featuresDropdownOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50 w-[330px] animate-in fade-in zoom-in-95 duration-150">
                  <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2 shadow-2xl space-y-1">
                    <a
                      href="#playground"
                      onClick={() => setFeaturesDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-primary transition-colors">
                          Trải nghiệm Live Demo
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          Thử nghiệm Cockpit inbox đa kênh thực tế
                        </div>
                      </div>
                    </a>

                    <a
                      href="#features"
                      onClick={() => setFeaturesDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline"
                    >
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          Tính năng Nổi bật
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          Hộp thư tập trung, chốt đơn, chống ban
                        </div>
                      </div>
                    </a>

                    <a
                      href="#deepdive"
                      onClick={() => setFeaturesDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline"
                    >
                      <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          Công nghệ Trợ lý AI
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          AI Co-pilot phản hồi 0.5s, học bảng giá shop
                        </div>
                      </div>
                    </a>

                    <a
                      href="#roi"
                      onClick={() => setFeaturesDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          Tính toán ROI & Tiết kiệm
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          Đo lường chi phí nhân sự & doanh thu
                        </div>
                      </div>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <a href="#pricing" className="hover:text-foreground transition-colors no-underline">
              Bảng giá
            </a>
            <Link href="/blog" className="hover:text-foreground transition-colors no-underline flex items-center gap-1.5">
              <span>Blog</span>
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                Mới
              </span>
            </Link>
            <a href="#faq" className="hover:text-foreground transition-colors no-underline">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {isLoggedIn ? (
              <MagneticWrapper strength={0.3}>
                <Button asChild size="sm" className="inline-flex rounded-full bg-primary hover:bg-primary/90 text-white text-[12.5px] font-bold px-3.5 sm:px-4 h-9 shadow-xs cursor-pointer">
                  <Link href="/dashboard" className="flex items-center gap-1.5">
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Dashboard</span>
                  </Link>
                </Button>
              </MagneticWrapper>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex rounded-full text-foreground/80 hover:text-foreground text-[12.5px] font-semibold px-3 h-9 cursor-pointer">
                  <Link href="/login">
                    <span>Đăng nhập</span>
                  </Link>
                </Button>
                <MagneticWrapper strength={0.3}>
                  <Button asChild size="sm" className="inline-flex rounded-full bg-primary hover:bg-primary/90 text-white text-[12.5px] font-bold px-4 sm:px-4.5 h-9 shadow-xs cursor-pointer">
                    <Link href="/register" className="flex items-center gap-1.5">
                      <span>Dùng thử miễn phí</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                </MagneticWrapper>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-9 h-9 rounded-full border border-border bg-card/80 flex items-center justify-center text-foreground hover:bg-muted transition cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>
      </div>

      {/* Mobile Navigation Dropdown / Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-4 top-[calc(var(--banner-top-offset,0px)+76px)] z-50 md:hidden bg-card/95 backdrop-blur-2xl border border-border rounded-3xl p-5 shadow-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-200">
          <nav className="flex flex-col gap-2.5 text-sm font-semibold text-foreground">
            <a
              href="#playground"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Trải nghiệm Live Demo
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Tính năng nổi bật
            </a>
            <a
              href="#deepdive"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Công nghệ Trợ lý AI
            </a>
            <a
              href="#roi"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Tính toán ROI &amp; Tiết kiệm
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Bảng giá dịch vụ
            </a>
            <Link
              href="/blog"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition flex items-center justify-between"
            >
              <span>Blog &amp; Cẩm nang bán hàng</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                Mới
              </span>
            </Link>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Câu hỏi thường gặp (FAQ)
            </a>
          </nav>

          <div className="pt-2 border-t border-border flex flex-col gap-2">
            {isLoggedIn ? (
              <Button asChild className="w-full rounded-2xl bg-primary text-white font-bold h-10 shadow-xs">
                <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  <LayoutDashboard className="w-4 h-4 mr-2" /> Vào Dashboard
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild className="w-full rounded-2xl bg-primary text-white font-bold h-10 shadow-xs">
                  <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                    Bắt đầu dùng thử miễn phí 30 ngày
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full rounded-2xl border-border h-10 font-bold">
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    Đăng nhập tài khoản
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================= SECTION 1: HERO & COCKPIT PLAYGROUND ================= */}
      <section className="relative z-20 pt-[calc(var(--banner-top-offset,0px)+128px)] pb-16 px-6 max-w-[1240px] mx-auto text-center flex flex-col items-center gap-7 transition-all duration-300">

        
        {/* Tagline Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card/90 border border-border font-mono text-[12px] shadow-xs backdrop-blur-md hover:border-primary/40 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-foreground font-medium">Trợ lý AI bán hàng đa kênh cho Zalo, Facebook, Shopee, TikTok &amp; Telegram</span>
        </div>

        {/* 2-Column Hero Title + Subtitle */}
        <div className="max-w-[1080px] grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-10 items-center text-left">
          <h1 className="font-medium text-[36px] sm:text-[42px] md:text-[48px] leading-[1.2] tracking-normal m-0 text-[#1D2939] dark:text-slate-100">
            <TextReveal
              text="Hộp thư bán hàng đa kênh & tự động hóa chốt đơn với AI"
              highlightWords={['tự', 'động', 'hóa', 'chốt', 'đơn', 'với', 'AI']}
              duration={1.0}
              stagger={0.03}
            />
          </h1>

          <p className="text-[14px] text-muted-foreground leading-[1.7] m-0">
            Gom toàn bộ hội thoại từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage, Shopee, TikTok, Instagram &amp; Telegram về một giao diện tập trung. Tích hợp Trợ lý AI tư vấn theo catalog shop, chốt đơn 24/7 và bộ giáp <strong className="text-foreground font-semibold">Anti-ban bảo vệ an toàn 100% tài khoản</strong>.
          </p>
        </div>

        {/* CTA Buttons with Magnetic Attraction */}
        <div className="flex items-center gap-3.5 flex-wrap justify-center pt-2">
          <MagneticWrapper strength={0.35}>
            <Button asChild size="lg" className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-[14px] px-8 h-12 shadow-md shadow-primary/25 cursor-pointer transition-all active:scale-[0.98]">
              <Link href={isLoggedIn ? '/dashboard' : '/register'}>
                <span>{isLoggedIn ? 'Vào Dashboard quản trị' : 'Bắt đầu dùng thử miễn phí 30 ngày'}</span>
              </Link>
            </Button>
          </MagneticWrapper>

          <MagneticWrapper strength={0.35}>
            <Button asChild variant="outline" size="lg" className="rounded-full border-border bg-card/80 backdrop-blur-md text-foreground font-bold text-[13.5px] px-6 h-12 gap-2 shadow-xs cursor-pointer hover:border-primary/40 transition-all active:scale-[0.98]">
              <a href="#playground">
                <Play className="w-3.5 h-3.5 text-primary fill-primary" />
                <span>Trải nghiệm Live Demo</span>
              </a>
            </Button>
          </MagneticWrapper>
        </div>

        {/* Floating Platform Sync Badges with 6 Official Logos & Magnetic Interactions */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 pt-4 flex-wrap">
          <span className="text-[12px] font-semibold text-muted-foreground font-mono">
            Đồng bộ hội thoại trực tiếp từ:
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap justify-center">
            {[
              { id: 'zalo', name: 'Zalo', delay: '0s', dur: '3.2s' },
              { id: 'facebook', name: 'Facebook', delay: '0.3s', dur: '3.5s' },
              { id: 'instagram', name: 'Instagram', delay: '0.6s', dur: '3.3s' },
              { id: 'shopee', name: 'Shopee', delay: '0.2s', dur: '3.7s' },
              { id: 'telegram', name: 'Telegram', delay: '0.5s', dur: '3.4s' },
              { id: 'tiktok', name: 'TikTok', delay: '0.8s', dur: '3.6s' },
            ].map((platform) => (
              <MagneticWrapper key={platform.id} strength={0.25}>
                <div
                  className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-card border border-border/80 shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
                  style={{ animation: `floatY ${platform.dur} ease-in-out ${platform.delay} infinite` }}
                >
                  <PlatformLogo platform={platform.id} size="sm" className="group-hover:scale-110 transition-transform" />
                  <span className="text-[12px] font-bold text-foreground group-hover:text-primary transition-colors">
                    {platform.name}
                  </span>
                </div>
              </MagneticWrapper>
            ))}
          </div>
        </div>


        {/* ================= LIVE COCKPIT PLAYGROUND (MACBOOK CHASSIS WITH SPOTLIGHT) ================= */}
        <div id="playground" className="pt-8 max-w-[1080px] w-full text-left">
          <SpotlightCard
            className="rounded-[24px] p-[1px] bg-gradient-to-b from-primary/30 via-border to-border/40 shadow-2xl shadow-primary/10"
            spotlightColor="rgba(99, 102, 241, 0.18)"
          >
            <div className="bg-card rounded-[23px] overflow-hidden border border-border/80">
              
              {/* MacBook Top Title Bar */}
              <div className="px-5 py-3.5 bg-muted/60 border-b border-border flex items-center justify-between flex-wrap gap-2.5 select-none backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
                    <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
                    <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground pl-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-bold text-foreground">inbox.vichat.vn</span>
                    <span>—</span>
                    <span>Live Cockpit Simulator</span>
                  </div>
                </div>

                {/* Right: Channel Segmented Tabs */}
                <div className="flex items-center gap-1 bg-muted p-1 rounded-full border border-border">
                  {CONVERSATIONS.map((ch) => {
                    const isSelected = selectedConv === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectConv(ch.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'bg-transparent text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <PlatformLogo platform={ch.channel} size="xs" />
                        <span>{ch.channelName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Split Cockpit: Left conversations & Right chat view */}
              <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] min-h-[380px]">
                {/* Left Channel List with Real Avatars */}
                <div className="border-r border-border p-3.5 flex flex-col gap-2 bg-muted/20 hidden md:flex">
                  <div className="flex items-center justify-between px-1.5 py-1 font-mono text-[10px] font-bold uppercase text-muted-foreground">
                    <span>Hội Thoại Trực Tiếp</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-emerald-500/30 text-emerald-600 bg-emerald-500/10">Active</Badge>
                  </div>

                  {CONVERSATIONS.map((c) => {
                    const isSelected = selectedConv === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => selectConv(c.id)}
                        className={`p-2.5 rounded-xl cursor-pointer flex items-start gap-3 transition-all ${
                          isSelected
                            ? 'bg-primary/10 border border-primary/30 shadow-xs'
                            : 'hover:bg-muted/50 border border-transparent'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={c.customerAvatar}
                            alt={c.customerName}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-border"
                          />
                          <div className="absolute -bottom-1 -right-1">
                            <PlatformLogo platform={c.channel} size="xs" />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-foreground truncate">{c.customerName}</span>
                            <span className="text-[10px] text-muted-foreground">{c.time}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {c.customerMsg}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right Chat View with Live AI Interaction */}
                <div className="p-5 flex flex-col justify-between gap-4 bg-card">
                  <div className="space-y-4">
                    {/* Customer Message */}
                    <div className="flex items-start gap-3">
                      <img
                        src={activeConv.customerAvatar}
                        alt={activeConv.customerName}
                        className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-border"
                      />
                      <div className="p-3.5 rounded-2xl rounded-tl-xs bg-muted/60 text-xs text-foreground max-w-[82%] leading-relaxed">
                        {activeConv.customerMsg}
                      </div>
                    </div>

                    {/* AI Thinking Animation or Message */}
                    {aiThinking ? (
                      <div className="flex items-center gap-2 text-xs font-mono text-primary animate-pulse pl-11">
                        <Bot className="w-4 h-4 animate-spin" /> Trợ lý AI đang đọc catalog và soạn câu trả lời...
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 justify-end">
                        <div className="space-y-1.5 max-w-[88%] text-right">
                          <div className="flex items-center justify-end gap-2 text-[10px] font-mono text-muted-foreground">
                            <span className="flex items-center gap-1 text-primary font-bold">
                              <Sparkles className="w-3 h-3" /> Trợ lý AI Co-pilot phản hồi (0.5s)
                            </span>
                            <span>·</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Anti-ban: An toàn</span>
                          </div>
                          <div className="p-3.5 rounded-2xl rounded-tr-xs bg-primary text-primary-foreground text-xs text-left leading-relaxed shadow-sm">
                            {activeConv.aiReply}
                          </div>

                          {/* Product Card embedded inside AI bubble */}
                          <div className="p-3 rounded-xl bg-muted/70 border border-border text-left flex items-center justify-between gap-3 shadow-xs">
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-foreground truncate">{activeConv.productName}</div>
                              <div className="text-[11px] text-primary font-semibold mt-0.5">
                                Ưu đãi: {activeConv.productPrice} <span className="line-through text-muted-foreground font-normal text-[10px]">{activeConv.originalPrice}</span>
                              </div>
                            </div>
                            <Badge className="bg-emerald-600 text-white shrink-0 text-[10px] font-bold">Còn hàng</Badge>
                          </div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                          <Bot className="w-4 h-4" />
                        </div>
                      </div>
                    )}

                    {/* Order Auto-created Notification */}
                    {showOrderToast && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center justify-between gap-2.5 flex-wrap">
                        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span><strong>Đã tạo đơn:</strong> {activeConv.customerName} ({activeConv.phone}) — {activeConv.orderTotal}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/15">
                          Sync Sheets ✓
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Bottom Status Bar */}
                  <div className="pt-3 border-t border-border flex items-center justify-between font-mono text-[11px] text-muted-foreground flex-wrap gap-2">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Round-robin Phân công · Anti-ban Guard Active
                    </span>
                    <span className="text-primary font-bold">
                      Live Simulator Connected ✓
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 2: FULL-WIDTH METRICS & SOCIAL PROOF RIBBON ================= */}
      <section className="w-full border-y border-slate-200/90 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/80 backdrop-blur-md py-12 relative z-20 overflow-hidden">
        <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-1">
            <div className="font-semibold text-3xl sm:text-4xl tracking-normal text-foreground">500+</div>
            <div className="text-xs text-muted-foreground font-medium">Doanh nghiệp &amp; chủ shop tin dùng</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-3xl sm:text-4xl tracking-normal text-foreground">1.5M+</div>
            <div className="text-xs text-muted-foreground font-medium">Tin nhắn xử lý đa kênh mỗi tháng</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-3xl sm:text-4xl tracking-normal text-primary">99.8%</div>
            <div className="text-xs text-muted-foreground font-medium">Độ chính xác tư vấn &amp; chốt đơn</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-3xl sm:text-4xl tracking-normal text-emerald-500">100%</div>
            <div className="text-xs text-muted-foreground font-medium">An toàn thuật toán Anti-ban Zalo</div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: BENTO FEATURES WITH SPOTLIGHT HOVER ================= */}
      <section id="features" className="py-24 px-6 max-w-[1240px] mx-auto flex flex-col gap-12 relative z-20">
        <div className="text-center flex flex-col gap-3 max-w-[650px] mx-auto">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
            Hệ sinh thái tính năng
          </Badge>
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-normal text-foreground">
            <TextReveal
              text="Giải pháp bán hàng & tự động hóa toàn diện"
              highlightWords={['tự', 'động', 'hóa', 'toàn', 'diện']}
            />
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Thiết kế chuyên sâu cho các shop bán lẻ, doanh nghiệp thương mại điện tử và đội ngũ CSKH chuyên nghiệp.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Card 1: Hộp thư Đa kênh (Span 7) */}
          <SpotlightCard
            className="md:col-span-7 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(99, 102, 241, 0.15)"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <PlatformLogo platform="zalo" size="sm" />
                <PlatformLogo platform="facebook" size="sm" />
                <PlatformLogo platform="instagram" size="sm" />
                <PlatformLogo platform="shopee" size="sm" />
                <PlatformLogo platform="telegram" size="sm" />
                <PlatformLogo platform="tiktok" size="sm" />
              </div>
              <h3 className="font-semibold text-2xl tracking-normal text-foreground group-hover:text-primary transition-colors">
                Hộp Thư Đa Kênh Tập Trung Tất Cả Nền Tảng
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Đồng bộ tin nhắn từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage, Shopee, TikTok, Instagram &amp; Telegram về một màn hình duy nhất. Phân công sale thông minh bằng thuật toán Round-Robin, gắn nhãn phân loại khách hàng và không bao giờ bỏ sót tin nhắn.
              </p>
            </div>
            <div className="p-3.5 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between font-mono text-xs mt-6">
              <span className="text-foreground font-medium">✓ Phân phối hội thoại đồng đều cho Sale</span>
              <Badge className="bg-primary text-primary-foreground font-bold">Round-Robin</Badge>
            </div>
          </SpotlightCard>

          {/* Card 2: Trợ lý AI Persona (Span 5) */}
          <SpotlightCard
            className="md:col-span-5 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(168, 85, 247, 0.18)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-xl tracking-normal text-foreground group-hover:text-primary transition-colors">
                Trợ Lý AI Persona 24/7
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                AI tự học catalog sản phẩm, hiểu tâm lý và phản hồi đúng giọng văn của shop. Tư vấn khách hàng, gửi hình ảnh thực tế và tự động chốt đơn kể cả khi bạn đang ngủ.
              </p>
            </div>
            <Badge variant="outline" className="self-start px-3 py-1 bg-primary/10 text-primary border-primary/30 text-xs font-bold mt-6">
              Tích hợp Claude 3.5 Sonnet &amp; GPT-4o
            </Badge>
          </SpotlightCard>

          {/* Card 3: Bộ Giáp Anti-ban (Span 5) */}
          <SpotlightCard
            className="md:col-span-5 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-emerald-500/40"
            spotlightColor="rgba(16, 185, 129, 0.18)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-xl tracking-normal text-foreground group-hover:text-emerald-500 transition-colors">
                Bộ Giáp Anti-ban Zalo Độc Quyền
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học và tự động biến đổi nội dung để bảo vệ 100% tài khoản kinh doanh khỏi bị quét spam.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 font-mono text-xs text-emerald-700 dark:text-emerald-400 space-y-1 mt-6">
              <div>✓ Giãn cách ngẫu nhiên 3s – 12s</div>
              <div>✓ Nghỉ đêm sinh học tự động</div>
            </div>
          </SpotlightCard>

          {/* Card 4: CRM & Google Sheets (Span 7) */}
          <SpotlightCard
            className="md:col-span-7 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(56, 189, 248, 0.16)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-2xl tracking-normal text-foreground group-hover:text-primary transition-colors">
                Đồng Bộ CRM, POS &amp; Tự Động Đẩy Đơn Google Sheets
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Trích xuất tên khách, số điện thoại, địa chỉ và giá trị đơn hàng ngay trong đoạn chat. Đẩy dữ liệu về Google Sheets hoặc webhook CRM của doanh nghiệp chỉ trong 0.5 giây.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="font-bold text-xs text-foreground">Webhook POST JSON</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Kết nối ERP, KiotViet, Sapo linh hoạt</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="font-bold text-xs text-foreground">Google Sheets Realtime</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Đẩy đơn tự động không cần lập trình</div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 4: FULL-WIDTH CONTRAST STRIP — AI DEEP DIVE ================= */}
      <section id="deepdive" className="w-full bg-slate-950 text-white py-24 border-y border-slate-800 relative overflow-hidden z-20">
        <div className="absolute -top-40 right-10 w-96 h-96 bg-primary/20 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-40 left-10 w-96 h-96 bg-sky-500/20 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge className="bg-primary/20 text-sky-300 border-primary/40 font-mono text-xs">
              ⚡ Công nghệ Deep Intelligence
            </Badge>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-normal leading-tight">
              <TextReveal
                text="Khách hàng nhắn tin bất kỳ lúc nào, AI chốt đơn ngay lập tức."
                highlightWords={['AI', 'chốt', 'đơn', 'ngay', 'lập', 'tức.']}
                highlightClassName="bg-gradient-to-r from-sky-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent"
              />
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              ViChat AI không chỉ đơn thuần là chatbot trả lời mẫu có sẵn. Chúng tôi huấn luyện mô hình ngôn ngữ lớn (LLM) hiểu ngữ cảnh thương mại, đọc hiểu hình ảnh sản phẩm gửi từ khách hàng, xử lý khiếu nại và chuyển đổi khách vãng lai thành đơn hàng thực thụ.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">✓</div>
                <span className="text-sm font-medium text-slate-200">Hiểu hơn 20+ phương ngữ và tiếng lóng mua sắm tại Việt Nam</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">✓</div>
                <span className="text-sm font-medium text-slate-200">Nhận diện hình ảnh sản phẩm &amp; ảnh bill chuyển khoản trong 0.8s</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">✓</div>
                <span className="text-sm font-medium text-slate-200">Tự động bàn giao hội thoại cho nhân viên khi phát hiện khách VIP</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <SpotlightCard
              className="p-6 sm:p-8 rounded-3xl bg-slate-950/80 border border-slate-800 shadow-2xl backdrop-blur-xl space-y-6"
              spotlightColor="rgba(56, 189, 248, 0.15)"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-slate-200 font-bold">AI Persona Pipeline</span>
                </div>
                <span>Claude 3.5 + GPT-4o Hybrid</span>
              </div>

              <div className="space-y-4 text-xs font-mono">
                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 space-y-1">
                  <span className="text-sky-400 font-bold block">1. Input Context Ingestion</span>
                  <p className="text-slate-400 font-sans text-[11px]">Nạp tự động Catalog sản phẩm, giá bán, tồn kho và các chính sách khuyến mãi của shop.</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 space-y-1">
                  <span className="text-purple-400 font-bold block">2. Vision &amp; Sentiment Analysis</span>
                  <p className="text-slate-400 font-sans text-[11px]">Quét ảnh khách gửi, phân tích độ cấp thiết và phân loại khách hàng tiềm năng cao.</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 space-y-1">
                  <span className="text-emerald-400 font-bold block">3. Autonomous Closing &amp; Sync</span>
                  <p className="text-slate-400 font-sans text-[11px]">Tạo đơn hàng, đẩy dữ liệu về Google Sheets / POS và gửi mã vận đơn cho khách.</p>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* ================= SECTION 5: INTERACTIVE ROI CALCULATOR ================= */}
      <section id="roi" className="w-full bg-slate-100/70 dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800 py-24 px-6 relative z-20">
        <div className="max-w-[1180px] mx-auto flex flex-col gap-8">
          <div className="text-center flex flex-col gap-3 max-w-[700px] mx-auto">
            <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
              Tính toán hiệu quả đầu tư (ROI)
            </Badge>
            <h2 className="font-semibold text-3xl sm:text-4xl tracking-normal text-[#1D2939] dark:text-slate-100">
              <TextReveal
                text="ViChat giúp bạn tiết kiệm & bứt phá bao nhiêu?"
                highlightWords={['tiết', 'kiệm', '&', 'bứt', 'phá']}
              />
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Điều chỉnh các thông số kinh doanh thực tế để xem ngay giá trị tiết kiệm chi phí nhân sự và doanh số tăng thêm khi ứng dụng Trợ lý AI ViChat.
            </p>
          </div>

          {/* Preset Profiles Selection */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mr-1">Chọn nhanh quy mô mẫu:</span>
            <button
              type="button"
              onClick={() => applyPreset('small')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                presetProfile === 'small'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              🛍️ Shop Nhỏ (120 tin · 1 NV)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('medium')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                presetProfile === 'medium'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              🏬 SME Đa Kênh (400 tin · 4 NV)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('enterprise')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                presetProfile === 'enterprise'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40'
              }`}
            >
              🏢 Doanh Nghiệp Lớn (1.200 tin · 10 NV)
            </button>
          </div>

          {/* 2-Column Split Interactive Calculator */}
          <SpotlightCard
            className="p-6 sm:p-9 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl"
            spotlightColor="rgba(99, 102, 241, 0.15)"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch w-full">
              {/* Left Column: Sliders (lg:col-span-6) */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-semibold text-[#1D2939] dark:text-slate-100 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary" />
                      Thông số vận hành hiện tại
                    </span>
                    <span className="text-xs text-slate-400 font-mono">Real-time calculate</span>
                  </div>

                  {/* Slider 1: Chats Per Day */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-primary" /> Số tin nhắn khách hỏi mỗi ngày
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {chatsPerDay.toLocaleString('vi-VN')} tin/ngày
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
                        <Users className="w-3.5 h-3.5 text-primary" /> Nhân sự trực chat &amp; CSKH
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {teamMembers} nhân sự (7.5tr/tháng)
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
                        <ShoppingCart className="w-3.5 h-3.5 text-primary" /> Giá trị trung bình 1 đơn hàng (AOV)
                      </span>
                      <span className="font-mono text-primary text-xs font-semibold bg-primary/10 px-2.5 py-0.5 rounded-md">
                        {avgOrderValue.toLocaleString('vi-VN')}đ / đơn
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

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                  💡 <em>Dữ liệu thống kê từ 2,500+ chủ shop: Trợ lý AI trực phản hồi &lt;0.5s giúp tăng 6% tỷ lệ chốt đơn (khách không bỏ sang shop khác) và giảm 45% tải công việc nhân sự.</em>
                </div>
              </div>

              {/* Right Column: High-Impact Breakdown & ROI Summary (lg:col-span-6) */}
              <div className="lg:col-span-6 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-violet-50/80 via-indigo-50/40 to-emerald-50/60 dark:from-slate-800 dark:via-slate-800/90 dark:to-indigo-950/40 border border-slate-200/90 dark:border-slate-700 flex flex-col justify-between space-y-5">
                {/* Top Highlight Banner */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider font-mono">
                      Tổng giá trị nhận lại ước tính
                    </span>
                    <Badge className="bg-emerald-600 text-white font-mono text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                      ROI Gấp {roiMultiple}x chi phí
                    </Badge>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-semibold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
                      +{totalBenefitNum.toLocaleString('vi-VN')}đ
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">/ tháng</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-normal">
                    Gồm <strong>{costSavedNum.toLocaleString('vi-VN')}đ</strong> chi phí lương nhân sự được tối ưu hóa + <strong>{Math.round(extraRevenueNum * 0.25).toLocaleString('vi-VN')}đ</strong> lợi nhuận từ đơn hàng tăng thêm.
                  </p>
                </div>

                {/* 4 Metric Cards Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" /> Tốc độ phản hồi
                    </div>
                    <div className="text-base sm:text-lg font-semibold font-mono text-[#1D2939] dark:text-slate-100">
                      &lt; 0.5 giây
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold">Tăng 98% tốc độ</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-primary" /> Giờ làm việc tiết kiệm
                    </div>
                    <div className="text-base sm:text-lg font-semibold font-mono text-primary">
                      {hoursSaved.toLocaleString('vi-VN')}h / tháng
                    </div>
                    <div className="text-[10px] text-slate-500">~{(hoursSaved / 160).toFixed(1)} nhân sự full-time</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Tối ưu chi phí lương
                    </div>
                    <div className="text-base sm:text-lg font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                      {costSavedNum.toLocaleString('vi-VN')}đ
                    </div>
                    <div className="text-[10px] text-slate-500">Giảm tải 45% khối lượng</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                      <ShoppingCart className="w-3.5 h-3.5 text-sky-500" /> Đơn hàng chốt thêm
                    </div>
                    <div className="text-base sm:text-lg font-semibold font-mono text-sky-600 dark:text-sky-400">
                      +{extraOrders} đơn / tháng
                    </div>
                    <div className="text-[10px] text-slate-500">+{((extraRevenueNum) / 1000000).toFixed(1)}tr doanh số</div>
                  </div>
                </div>

                {/* Direct Action CTA Button */}
                <Button asChild className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-medium text-xs h-11 shadow-primary-btn cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]">
                  <Link href={isLoggedIn ? '/dashboard' : '/register'} className="flex items-center justify-center gap-2">
                    <span>{isLoggedIn ? 'Vào Dashboard quản trị' : 'Dùng thử 30 ngày để đạt mức ROI này'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 6: PRICING (CONTAINED 1180px) ================= */}
      <section id="pricing" className="py-24 px-6 max-w-[1180px] mx-auto flex flex-col gap-12 relative z-20">
        <div className="text-center flex flex-col gap-3 max-w-[580px] mx-auto">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
            Bảng giá minh bạch
          </Badge>
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-normal text-foreground">
            <TextReveal
              text="Bảng giá minh bạch, linh hoạt"
              highlightWords={['minh', 'bạch,', 'linh', 'hoạt']}
            />
          </h2>
          <p className="text-sm text-muted-foreground">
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

          // Helper format số quota (nếu -1 → "Không giới hạn", nếu 0 → "Không hỗ trợ")
          const fmtQuota = (n: number | undefined, fallback: string): string => {
            if (n === undefined) return fallback;
            if (n === -1) return 'Không giới hạn';
            if (n === 0) return 'Không hỗ trợ';
            return n.toLocaleString('vi-VN');
          };

          // Helper tính tổng số kênh
          const totalChannels = (p: PackageInfo | undefined) => {
            if (!p) return '—';
            const zalo = p.maxZaloAccounts > 0 ? p.maxZaloAccounts : 0;
            const fb = (p.maxFacebookAccounts ?? 0) > 0 ? (p.maxFacebookAccounts ?? 0) : 0;
            const tg = (p.maxTelegramAccounts ?? 0) > 0 ? (p.maxTelegramAccounts ?? 0) : 0;
            const tt = (p.maxTiktokAccounts ?? 0) > 0 ? (p.maxTiktokAccounts ?? 0) : 0;
            if (zalo === -1 || fb === -1 || tg === -1 || tt === -1) return 'Không giới hạn';
            return String(zalo + fb + tg + tt);
          };

          // Helper format anti-ban level
          const antibanLabel = (p: PackageInfo | undefined) => {
            const level = (p?.featureFlags as Record<string, unknown> | undefined)?.antiban;
            if (level === 'advanced') return 'Adaptive 24/7';
            if (level === 'basic') return 'Cơ bản';
            return 'Không hỗ trợ';
          };

          // Helper check AI có bật không
          const aiEnabled = (p: PackageInfo | undefined) => {
            return Boolean((p?.featureFlags as Record<string, unknown> | undefined)?.ai);
          };

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* Plan 1: Free */}
              <SpotlightCard
                className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700"
                spotlightColor="rgba(148, 163, 184, 0.15)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg text-foreground">Gói Miễn Phí</h3>
                    <p className="text-xs text-muted-foreground mt-1">Trải nghiệm cá nhân</p>
                  </div>
                  <div className="font-semibold text-3xl text-foreground">
                    {freePriceText} <span className="text-xs font-normal text-muted-foreground">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground">
                    <li className="flex items-center gap-2">✓ {totalChannels(freePkg)} kênh kết nối (Zalo / Facebook / Telegram / TikTok)</li>
                    <li className="flex items-center gap-2">✓ Hộp thư hội thoại đa kênh</li>
                    <li className="flex items-center gap-2">
                      ✓ {aiEnabled(freePkg) ? `${fmtQuota(freePkg?.aiMonthlyQuota, '100')} tin nhắn AI / tháng` : 'Không hỗ trợ Trợ lý AI'}
                    </li>
                    <li className="flex items-center gap-2">✓ Anti-ban: {antibanLabel(freePkg)}</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-bold text-xs h-10 mt-6 border-slate-200 dark:border-slate-800">
                  <Link href="/register">Đăng ký miễn phí</Link>
                </Button>
              </SpotlightCard>

              {/* Plan 2: PRO (Featured) */}
              <SpotlightCard
                className="p-8 rounded-3xl bg-white dark:bg-slate-900 border-2 border-primary relative shadow-2xl shadow-primary/20 scale-105"
                spotlightColor="rgba(99, 102, 241, 0.22)"
              >
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 shadow-xs">
                  Khuyên dùng
                </Badge>
                <div className="space-y-4 pt-1">
                  <div>
                    <h3 className="font-semibold text-lg text-foreground">Gói PRO Doanh Nghiệp</h3>
                    <p className="text-xs text-primary font-bold mt-1">Tăng trưởng doanh số nhanh</p>
                  </div>
                  <div className="font-semibold text-3xl text-foreground">
                    {proPriceText} <span className="text-xs font-normal text-muted-foreground">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground font-medium">
                    <li className="flex items-center gap-2">
                      ✓ {totalChannels(proPkg)} kênh kết nối (Zalo / Facebook / Telegram / TikTok)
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
                <Button asChild className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-11 shadow-md shadow-primary/25 mt-6">
                  <Link href={isLoggedIn ? '/dashboard/settings/payment?upgrade=pro' : '/login?redirect=/dashboard/settings/payment?upgrade=pro'}>
                    {isLoggedIn ? 'Nâng cấp PRO ngay' : 'Dùng thử PRO 30 ngày'}
                  </Link>
                </Button>
              </SpotlightCard>

              {/* Plan 3: Enterprise */}
              <SpotlightCard
                className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700"
                spotlightColor="rgba(56, 189, 248, 0.18)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg text-foreground">Gói Enterprise</h3>
                    <p className="text-xs text-muted-foreground mt-1">Doanh nghiệp quy mô lớn</p>
                  </div>
                  <div className="font-semibold text-3xl text-foreground">
                    {enterprisePriceText} <span className="text-xs font-normal text-muted-foreground">/ tùy chỉnh</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground">
                    <li className="flex items-center gap-2">✓ {totalChannels(enterprisePkg)} kênh kết nối (Zalo / Facebook / Telegram / TikTok)</li>
                    <li className="flex items-center gap-2">✓ AI Custom Model học dữ liệu riêng</li>
                    <li className="flex items-center gap-2">✓ Hỗ trợ kỹ thuật 1:1 chuyên biệt</li>
                    <li className="flex items-center gap-2">✓ Cam kết SLA 99.9% Uptime</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-bold text-xs h-10 mt-6 border-slate-200 dark:border-slate-800">
                  <Link href="/register">Liên hệ tư vấn</Link>
                </Button>
              </SpotlightCard>
            </div>
          );
        })()}
      </section>

      {/* ================= SECTION 7: FAQ (WITH SOFT BACKGROUND TINT) ================= */}
      <section id="faq" className="w-full bg-slate-100/60 dark:bg-slate-900/40 border-y border-slate-200/80 dark:border-slate-800 py-20 px-6 relative z-20">
        <div className="max-w-[820px] mx-auto flex flex-col gap-8">
          <div className="text-center flex flex-col gap-2.5">
            <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
              FAQ
            </Badge>
            <h2 className="font-semibold text-3xl tracking-normal text-foreground">
              <TextReveal
                text="Câu hỏi thường gặp"
                highlightWords={['thường', 'gặp']}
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
                      : 'border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-bold m-0 text-foreground">{faq.q}</h3>
                    <span className="shrink-0 font-bold text-base text-muted-foreground">
                      {isOpen ? '−' : '+'}
                    </span>
                  </div>
                  {isOpen && (
                    <p className="text-xs text-muted-foreground leading-relaxed mt-3 pt-3 border-t border-border m-0">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= SECTION 8: PREMIUM SAAS CTA SPOTLIGHT BANNER ================= */}
      <section className="py-20 px-6 max-w-[1240px] mx-auto w-full relative z-20">
        <SpotlightCard
          className="relative overflow-hidden rounded-[32px] p-10 sm:p-16 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800 shadow-2xl shadow-primary/15"
          spotlightColor="rgba(99, 102, 241, 0.25)"
        >
          {/* Subtle Ambient Radial Glows */}
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-primary/25 rounded-full blur-[90px] pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-sky-500/20 rounded-full blur-[90px] pointer-events-none" />

          <div className="max-w-[720px] mx-auto flex flex-col items-center gap-6 relative z-10">
            {/* Pill Tag */}
            <Badge className="bg-primary/20 border border-primary/40 text-sky-300 font-mono text-xs font-bold gap-1.5 px-3.5 py-1 backdrop-blur-md shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              Khởi tạo ngay trong 30 giây · Không cần thẻ tín dụng
            </Badge>

            {/* Main Title */}
            <h2 className="font-medium text-3xl sm:text-4xl md:text-5xl tracking-normal text-white leading-tight m-0">
              <TextReveal
                text="Sẵn sàng bứt phá doanh số cùng ViChat ?"
                highlightWords={['ViChat', '?']}
                highlightClassName="bg-gradient-to-r from-sky-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent"
              />
            </h2>

            {/* Description */}
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed m-0 max-w-[580px]">
              Đăng ký dùng thử 30 ngày đầy đủ tính năng PRO hoàn toàn miễn phí. Gom trọn vẹn Zalo, Facebook, Shopee, TikTok &amp; Telegram về một nơi.
            </p>

            {/* Action Buttons with Magnetic Attraction */}
            <div className="flex items-center gap-3.5 flex-wrap justify-center pt-2">
              <MagneticWrapper strength={0.35}>
                <Button asChild size="lg" className="rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm px-8 h-12 shadow-xl shadow-primary/30 cursor-pointer transition-all hover:scale-105 active:scale-95">
                  <Link href="/register">
                    <span>Bắt đầu dùng thử miễn phí 30 ngày</span>
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </MagneticWrapper>

              <MagneticWrapper strength={0.35}>
                <Button asChild variant="outline" size="lg" className="rounded-full border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-bold text-sm px-6 h-12 cursor-pointer transition-all">
                  <a href="#pricing">
                    <span>Xem chi tiết bảng giá</span>
                  </a>
                </Button>
              </MagneticWrapper>
            </div>

            {/* Trust Points */}
            <div className="flex items-center justify-center gap-6 pt-4 flex-wrap text-xs text-slate-400 font-mono">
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

      {/* ================= SECTION 9: DARK ENTERPRISE SAAS FOOTER (SLATE-950) ================= */}
      <footer className="w-full pt-16 pb-12 px-6 bg-slate-950 text-slate-400 border-t border-slate-800 relative z-20 text-left select-none">
        <div className="max-w-[1240px] mx-auto space-y-12">
          
          {/* Top Row: Main Brand Column + 4 Nav Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.2fr] gap-10">
            
            {/* Brand Column */}
            <div className="space-y-4">
              <Link href="/" className="flex items-center gap-2.5 no-underline group shrink-0">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                  <img
                    src="/images/logo-vichat-Photoroom.png"
                    alt="ViChat Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="font-semibold text-[18px] tracking-normal text-white">
                  ViChat
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary-400 border border-primary/30">
                  v2.0
                </span>
              </Link>

              <p className="text-[13px] text-slate-400 leading-relaxed">
                Hệ sinh thái Quản trị hội thoại tập trung &amp; Trợ lý AI Bán hàng Đa kênh hàng đầu Việt Nam. Tự động gom chat, chốt đơn 24/7 và bảo vệ 100% tài khoản với thuật toán Anti-ban sinh học độc quyền.
              </p>

              {/* Connected Platforms Strip */}
              <div className="space-y-2 pt-1">
                <span className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                  Nền tảng tích hợp chính thức:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {['zalo', 'facebook', 'instagram', 'shopee', 'telegram', 'tiktok'].map((p) => (
                    <div key={p} className="p-1 rounded-lg bg-slate-900 border border-slate-800 shadow-2xs hover:scale-110 transition-transform">
                      <PlatformLogo platform={p} size="xs" />
                    </div>
                  ))}
                </div>
              </div>

              {/* System Health Status Indicator */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-800/80 text-emerald-400 text-xs font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>Hệ thống hoạt động 99.99% SLA</span>
              </div>
            </div>

            {/* Column 1: Tính Năng */}
            <div className="space-y-3.5">
              <h4 className="text-[13px] font-bold font-heading text-slate-100 uppercase tracking-wider">
                Tính Năng Nổi Bật
              </h4>
              <ul className="space-y-2.5 text-[13px] text-slate-400 list-none p-0 m-0">
                <li><a href="#playground" className="hover:text-white transition-colors">Hộp thư đa kênh Omnichannel</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Trợ lý AI Persona &amp; Sandbox</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Bộ giáp Anti-ban Zalo</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Gửi tin nhắn hàng loạt Broadcast</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Đặt lịch &amp; Nhắc việc tự động</a></li>
                <li><a href="#roi" className="hover:text-white transition-colors">Báo cáo &amp; Phân tích ROI</a></li>
              </ul>
            </div>

            {/* Column 2: Kênh Hỗ Trợ */}
            <div className="space-y-3.5">
              <h4 className="text-[13px] font-bold font-heading text-slate-100 uppercase tracking-wider">
                Kênh Hỗ Trợ
              </h4>
              <ul className="space-y-2.5 text-[13px] text-slate-400 list-none p-0 m-0">
                <li className="flex items-center gap-2"><PlatformLogo platform="zalo" size="xs" /> <span>Zalo Cá Nhân &amp; OA</span></li>
                <li className="flex items-center gap-2"><PlatformLogo platform="facebook" size="xs" /> <span>Facebook Fanpage &amp; Msg</span></li>
                <li className="flex items-center gap-2"><PlatformLogo platform="instagram" size="xs" /> <span>Instagram Direct &amp; DM</span></li>
                <li className="flex items-center gap-2"><PlatformLogo platform="shopee" size="xs" /> <span>Shopee Chat Gian Hàng</span></li>
                <li className="flex items-center gap-2"><PlatformLogo platform="telegram" size="xs" /> <span>Telegram Bot &amp; Group</span></li>
                <li className="flex items-center gap-2"><PlatformLogo platform="tiktok" size="xs" /> <span>TikTok Shop &amp; Inbox</span></li>
              </ul>
            </div>

            {/* Column 3: Tài Nguyên */}
            <div className="space-y-3.5">
              <h4 className="text-[13px] font-bold font-heading text-slate-100 uppercase tracking-wider">
                Tài Nguyên
              </h4>
              <ul className="space-y-2.5 text-[13px] text-slate-400 list-none p-0 m-0">
                <li><Link href="/dashboard/guides" className="hover:text-white transition-colors">Hướng dẫn sử dụng (Docs)</Link></li>
                <li><a href="#playground" className="hover:text-white transition-colors">Trải nghiệm Live Cockpit</a></li>
                <li><a href="#roi" className="hover:text-white transition-colors">Công cụ tính toán ROI</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Bảng giá &amp; Gói cước</a></li>
                <li><Link href="/policy" className="hover:text-white transition-colors">Chính sách bảo mật dữ liệu</Link></li>
                <li><a href="#faq" className="hover:text-white transition-colors">Câu hỏi thường gặp (FAQ)</a></li>
              </ul>
            </div>

            {/* Column 4: Liên Hệ & Doanh Nghiệp */}
            <div className="space-y-3.5">
              <h4 className="text-[13px] font-bold font-heading text-slate-100 uppercase tracking-wider">
                Liên Hệ &amp; Hỗ Trợ
              </h4>
              <div className="space-y-2.5 text-[12.5px] text-slate-400">
                <div className="flex items-start gap-2">
                  <Phone className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-200 font-semibold">1900 8888</span> · <span className="text-slate-200 font-semibold">0908 123 456</span>
                    <span className="text-[11px] text-slate-500 block">Hỗ trợ kỹ thuật 24/7</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-200 font-semibold">support@vichat.vn</span>
                    <span className="text-[11px] text-slate-500 block">Phản hồi trong 15 phút</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-[12px] leading-snug text-slate-400">
                    Tòa nhà TechHub, Q. Cầu Giấy, Hà Nội &amp; Q. 1, TP. HCM
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Bottom Bar: Copyright, Security Certificate & Back to top */}
          <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-mono">
            <div className="flex items-center gap-3 flex-wrap">
              <span>© 2026 ViChat SaaS Platform. All rights reserved.</span>
              <span className="hidden sm:inline text-slate-800">•</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Chuẩn mã hóa 256-bit AES
              </span>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <Link href="/policy" className="hover:text-slate-300 transition-colors">
                Chính sách bảo mật
              </Link>
              <span>·</span>
              <Link href="/login" className="hover:text-slate-300 transition-colors">
                Đăng nhập
              </Link>
              <span>·</span>
              <Link href="/register" className="hover:text-slate-300 transition-colors">
                Đăng ký miễn phí
              </Link>
              <span>·</span>
              <button
                type="button"
                onClick={scrollToTop}
                className="text-slate-300 font-bold hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>↑ Về đầu trang</span>
              </button>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}

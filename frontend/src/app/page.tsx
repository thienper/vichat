'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';

// ================= AUTHENTIC PLATFORM LOGO COMPONENTS =================
function ZaloBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[6px] bg-[#0068FF] text-white flex items-center justify-center font-black text-[9px] select-none shrink-0 shadow-xs ${className}`}>
      Zalo
    </div>
  );
}

function FacebookBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[6px] bg-[#0084FF] text-white flex items-center justify-center shrink-0 shadow-xs ${className}`}>
      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
        <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.209V22l3.37-1.85c.915.253 1.888.39 2.895.39 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.05 12.433l-2.673-2.853-5.215 2.853 5.736-6.088 2.742 2.853 5.146-2.853-5.736 6.088z" />
      </svg>
    </div>
  );
}

function TelegramBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[6px] bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow-xs ${className}`}>
      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
      </svg>
    </div>
  );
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
    q: 'VieChat có bảo vệ tài khoản Zalo cá nhân khỏi bị khóa không (Anti-ban)?',
    a: 'Có! VieChat tích hợp bộ thuật toán Anti-ban độc quyền: tự động điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học, giới hạn dồn tin và cảnh báo sớm giúp tài khoản Zalo của bạn luôn an toàn.',
  },
  {
    q: 'Tôi có cần biết lập trình để huấn luyện Trợ lý AI không?',
    a: 'Hoàn toàn không! Bạn chỉ cần dán bảng giá, catalog sản phẩm hoặc tài liệu hướng dẫn vào trình soạn Persona. AI của VieChat (hỗ trợ Claude 3.5 & GPT-4o) sẽ tự động học và tư vấn khách hàng chuẩn xác theo phong cách của shop.',
  },
  {
    q: 'VieChat có hỗ trợ đẩy đơn hàng về CRM hoặc Google Sheets không?',
    a: 'Có sẵn 100%! Mỗi khi chốt đơn từ đoạn chat, hệ thống tự động trích xuất Tên, SĐT, Địa chỉ và đẩy dữ liệu về Google Sheets hoặc Webhook API của CRM/ERP chỉ trong 0.5 giây.',
  },
  {
    q: 'Thời gian dùng thử miễn phí như thế nào?',
    a: 'Bạn được trải nghiệm toàn bộ tính năng của gói PRO Doanh Nghiệp trong 30 ngày hoàn toàn miễn phí mà không cần nhập thẻ tín dụng.',
  },
];

export default function VieChatLandingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [selectedConv, setSelectedConv] = useState('conv-1');
  const [aiThinking, setAiThinking] = useState(false);
  const [showOrderToast, setShowOrderToast] = useState(true);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  // ROI Sliders
  const [chatsPerDay, setChatsPerDay] = useState(250);
  const [teamMembers, setTeamMembers] = useState(4);

  useEffect(() => {
    setIsLoggedIn(AuthService.isAuthenticated());
  }, []);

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

  const hoursSaved = Math.round(chatsPerDay * 0.08 * 30);
  const costSaved = Math.round(teamMembers * 7500000 * 0.45).toLocaleString('vi-VN');
  const extraRevenue = Math.round(chatsPerDay * 30 * 0.06 * 500000).toLocaleString('vi-VN');

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[oklch(0.985_0.004_250)] dark:bg-slate-950 text-[oklch(0.2_0.015_250)] dark:text-slate-100 font-sans relative overflow-x-hidden transition-colors duration-200">
      <style jsx global>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>

      {/* ================= NAV (WITH REAL VIECHAT LOGO) ================= */}
      <div className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <header className="pointer-events-auto max-w-[920px] w-full bg-[oklch(0.99_0.003_250/0.9)] dark:bg-slate-900/90 backdrop-blur-md border border-[oklch(0.9_0.01_250)] dark:border-slate-800 rounded-full shadow-[0_8px_30px_oklch(0.2_0_0/0.06)] px-6 h-14 flex items-center justify-between transition-all">
          <Link href="/" className="flex items-center gap-2.5 no-underline group shrink-0">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="VieChat Logo"
              className="w-8 h-8 object-contain rounded-lg shadow-2xs"
            />
            <span className="font-extrabold text-[16px] tracking-tight text-[oklch(0.2_0.015_250)] dark:text-white">
              VieChat
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[oklch(0.55_0.18_235/0.1)] text-[oklch(0.5_0.16_235)] dark:text-sky-400 border border-[oklch(0.55_0.18_235/0.2)]">
              v2.0
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-semibold text-[oklch(0.5_0.01_250)] dark:text-slate-400">
            <a href="#playground" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition-colors no-underline">
              Trải nghiệm Live
            </a>
            <a href="#features" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition-colors no-underline">
              Tính năng
            </a>
            <a href="#roi" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition-colors no-underline">
              Tính ROI
            </a>
            <a href="#pricing" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition-colors no-underline">
              Bảng giá
            </a>
            <a href="#faq" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition-colors no-underline">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {isLoggedIn ? (
              <Button asChild size="sm" className="rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white text-[12.5px] font-bold px-4 h-9 shadow-[0_4px_14px_oklch(0.55_0.18_235/0.3)]">
                <Link href="/dashboard">
                  <LayoutDashboard className="w-3.5 h-3.5 mr-1" />
                  <span>Dashboard ↗</span>
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white text-[12.5px] font-bold px-4 h-9 shadow-[0_4px_14px_oklch(0.55_0.18_235/0.3)]">
                <Link href="/register">
                  <span>Dùng thử miễn phí</span>
                </Link>
              </Button>
            )}
          </div>
        </header>
      </div>

      {/* ================= HERO ================= */}
      <section className="pt-32 pb-16 px-6 max-w-[1180px] mx-auto text-center flex flex-col items-center gap-7">
        {/* Monospace Tagline Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 font-mono text-[12px] shadow-[0_1px_2px_oklch(0.2_0_0/0.04)]">
          <span className="w-2 h-2 rounded-full bg-[oklch(0.55_0.18_235)] animate-pulse" />
          <span>Trợ lý AI bán hàng cho Facebook, Telegram &amp; Zalo</span>
        </div>

        {/* 2-Column Hero Title + Subtitle */}
        <div className="max-w-[1040px] grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-10 items-center text-left">
          <h1 className="font-black text-[32px] sm:text-[36px] md:text-[40px] leading-[1.2] tracking-tight m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
            Hộp thư bán hàng đa kênh &amp;
            <span className="bg-gradient-to-r from-[oklch(0.55_0.18_235)] to-[oklch(0.7_0.16_45)] bg-clip-text text-transparent">
              {' '}tự động hóa chốt đơn với AI
            </span>
          </h1>

          <p className="text-[13.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] m-0">
            Gom toàn bộ hội thoại từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage &amp; Telegram về một giao diện tập trung. Tích hợp Trợ lý AI tư vấn theo catalog shop, chốt đơn 24/7 và bộ giáp <strong className="text-[oklch(0.2_0.015_250)] dark:text-slate-100">Anti-ban bảo vệ tài khoản</strong>.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex items-center gap-3 flex-wrap justify-center pt-2">
          <Button asChild size="lg" className="rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white font-bold text-[13.5px] px-7 h-12 shadow-[0_8px_24px_oklch(0.55_0.18_235/0.3)]">
            <Link href={isLoggedIn ? '/dashboard' : '/register'}>
              <span>{isLoggedIn ? 'Vào Dashboard quản trị' : 'Bắt đầu dùng thử miễn phí 30 ngày'}</span>
            </Link>
          </Button>

          <Button asChild variant="outline" size="lg" className="rounded-full border-[oklch(0.85_0.01_250)] dark:border-slate-800 text-[oklch(0.2_0.015_250)] dark:text-slate-100 font-semibold text-[13.5px] px-6 h-12 gap-2">
            <a href="#playground">
              <span className="w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[8px] border-l-[oklch(0.5_0.16_235)]" />
              <span>Trải nghiệm Live Demo</span>
            </a>
          </Button>
        </div>

        {/* Floating Platform Sync Badges with Official Logos (Zalo, FB, Telegram) */}
        <div className="flex items-center justify-center gap-4 pt-5 flex-wrap">
          <span className="text-[11.5px] font-semibold text-[oklch(0.55_0.01_250)] dark:text-slate-400 font-mono">
            Đồng bộ liền mạch từ
          </span>
          <div className="flex items-center gap-3">
            {/* Zalo Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#0068FF] flex items-center justify-center text-white font-black text-[12px] shadow-[0_6px_16px_oklch(0.55_0.18_235/0.35)]"
              style={{ animation: 'floatY 3s ease-in-out infinite' }}
            >
              Zalo
            </div>

            {/* Facebook Messenger Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#0084FF] flex items-center justify-center text-white shadow-[0_6px_16px_oklch(0.6_0.15_250/0.35)]"
              style={{ animation: 'floatY 3s ease-in-out 0.3s infinite' }}
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.209V22l3.37-1.85c.915.253 1.888.39 2.895.39 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.05 12.433l-2.673-2.853-5.215 2.853 5.736-6.088 2.742 2.853 5.146-2.853-5.736 6.088z" />
              </svg>
            </div>

            {/* Telegram Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#229ED9] flex items-center justify-center text-white shadow-[0_6px_16px_oklch(0.6_0.15_230/0.3)]"
              style={{ animation: 'floatY 3s ease-in-out 0.6s infinite' }}
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
            </div>
          </div>
        </div>

        {/* ================= PLAYGROUND (PREMIUM MACBOOK WINDOW CHASSIS) ================= */}
        <div id="playground" className="pt-9 max-w-[1000px] w-full text-left">
          {/* MacBook Window Chassis Container */}
          <div className="relative rounded-[22px] p-[1px] bg-gradient-to-b from-slate-200/90 via-slate-300/40 to-slate-200/80 dark:from-slate-700/80 dark:via-slate-800/40 dark:to-slate-800/80 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_25px_70px_-15px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)]">
            <div className="bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 rounded-[21px] overflow-hidden">
              
              {/* MacBook Top Title Bar with Authentic Traffic Lights */}
              <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-b from-slate-100/90 to-slate-100/60 dark:from-slate-900/95 dark:to-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2.5 select-none">
                
                {/* Left: macOS Traffic Light Buttons */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 group cursor-default">
                    {/* Close (Red) */}
                    <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] shadow-2xs flex items-center justify-center text-[7px] font-bold text-[#4D0000] opacity-90 group-hover:opacity-100">
                      <span className="opacity-0 group-hover:opacity-100 leading-none">×</span>
                    </div>
                    {/* Minimize (Yellow) */}
                    <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123] shadow-2xs flex items-center justify-center text-[7px] font-bold text-[#5C3D00] opacity-90 group-hover:opacity-100">
                      <span className="opacity-0 group-hover:opacity-100 leading-none">−</span>
                    </div>
                    {/* Expand (Green) */}
                    <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] shadow-2xs flex items-center justify-center text-[6px] font-bold text-[#004707] opacity-90 group-hover:opacity-100">
                      <span className="opacity-0 group-hover:opacity-100 leading-none">+</span>
                    </div>
                  </div>

                  {/* Window Title */}
                  <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-slate-500 dark:text-slate-400 pl-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      inbox.viechat.vn
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">—</span>
                    <span>Live Cockpit</span>
                  </div>
                </div>

                {/* Right: Channel Segmented Tabs */}
                <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800/70 p-1 rounded-full border border-slate-300/60 dark:border-slate-700/60 shadow-2xs">
                  {CONVERSATIONS.map((ch) => {
                    const isSelected = selectedConv === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectConv(ch.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white shadow-xs'
                            : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {ch.channel === 'zalo' && <ZaloBrandIcon className="w-3.5 h-3.5 text-[7px]" />}
                        {ch.channel === 'facebook' && <FacebookBrandIcon className="w-3.5 h-3.5" />}
                        {ch.channel === 'telegram' && <TelegramBrandIcon className="w-3.5 h-3.5" />}
                        <span>{ch.channelName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Split Cockpit: Left conversations & Right chat view */}
              <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] min-h-[360px]">
                {/* Left Channel List with Real Avatars */}
                <div className="border-r border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col gap-2 bg-slate-50/70 dark:bg-slate-950/60 hidden md:flex">
                  <div className="flex items-center justify-between px-1.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    <span>Hội thoại trực tiếp</span>
                    <span className="px-2 py-0.5 rounded-full border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10">
                      Active
                    </span>
                  </div>

                  {CONVERSATIONS.map((ch) => {
                    const isSelected = selectedConv === ch.id;
                    return (
                      <div
                        key={ch.id}
                        onClick={() => selectConv(ch.id)}
                        className={`p-3 rounded-2xl cursor-pointer transition-all border ${
                          isSelected
                            ? 'bg-white dark:bg-slate-900 border-sky-500 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                            : 'bg-transparent border-transparent hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-[12.5px] text-slate-900 dark:text-slate-100">
                          <span className="flex items-center gap-2">
                            <div className="relative">
                              <img
                                src={ch.customerAvatar}
                                alt={ch.customerName}
                                className="w-6 h-6 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                              />
                              <div className="absolute -bottom-1 -right-1">
                                {ch.channel === 'zalo' && <ZaloBrandIcon className="w-3 h-3 text-[5px] rounded-[3px]" />}
                                {ch.channel === 'facebook' && <FacebookBrandIcon className="w-3 h-3 rounded-[3px]" />}
                                {ch.channel === 'telegram' && <TelegramBrandIcon className="w-3 h-3 rounded-[3px]" />}
                              </div>
                            </div>
                            <span className="ml-1">{ch.customerName}</span>
                          </span>
                          <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                            {ch.time}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                          {ch.customerMsg}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Right Live Stream View */}
                <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 bg-white dark:bg-slate-900">
                  <div className="flex flex-col gap-3.5">
                    {/* Customer Inbound Bubble with Real Customer Photo */}
                    <div className="flex items-start gap-2.5 max-w-[82%]">
                      <img
                        src={activeConv.customerAvatar}
                        alt={activeConv.customerName}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 shadow-2xs"
                      />
                      <div className="p-3 sm:px-4 rounded-[18px_18px_18px_4px] bg-slate-100/90 dark:bg-slate-800 text-[13px] leading-relaxed text-slate-800 dark:text-slate-100 border border-slate-200/60 dark:border-slate-700/60">
                        {activeConv.customerMsg}
                      </div>
                    </div>

                    {/* AI Response Bubble */}
                    <div className="flex items-start gap-2.5 max-w-[88%] ml-auto flex-row-reverse">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] flex items-center justify-center shrink-0 shadow-[0_2px_8px_oklch(0.55_0.18_235/0.3)]">
                        <span className="text-white text-[14px]">✦</span>
                      </div>

                      <div className="p-3.5 sm:px-4 rounded-[18px_18px_4px_18px] bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.5_0.17_220)] text-white flex flex-col gap-2.5 text-[13px] shadow-[0_8px_20px_oklch(0.55_0.18_235/0.2)]">
                        <div className="flex items-center justify-between font-mono text-[10px] opacity-85">
                          <span>✦ Trợ lý AI Co-pilot phản hồi (0.5s)</span>
                          <span>Anti-ban: An toàn</span>
                        </div>

                        {aiThinking ? (
                          <div className="flex items-center gap-2 opacity-90 py-1">
                            <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>AI đang tra cứu catalog &amp; tạo đơn...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2.5">
                            <p className="m-0 leading-relaxed">{activeConv.aiReply}</p>
                            <div className="p-2.5 sm:px-3 rounded-[14px] bg-white/15 border border-white/25 flex items-center justify-between gap-2.5 backdrop-blur-xs">
                              <div>
                                <div className="font-bold text-[11.5px]">{activeConv.productName}</div>
                                <div className="text-[10.5px] opacity-90">
                                  Ưu đãi: <strong>{activeConv.productPrice}</strong> <span className="line-through opacity-70">({activeConv.originalPrice})</span>
                                </div>
                              </div>
                              <span className="bg-white text-[oklch(0.3_0.1_235)] font-bold text-[9.5px] px-2.5 py-1 rounded-full shrink-0 shadow-2xs">
                                Còn hàng
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Auto Order Toast */}
                    {showOrderToast && (
                      <div className="p-3 rounded-[16px] bg-emerald-500/10 border border-emerald-500/25 text-[12px] flex items-center justify-between gap-2.5 flex-wrap shadow-2xs">
                        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                          <span className="font-bold">✓ Đã tạo đơn:</span>
                          <span>{activeConv.customerName} ({activeConv.phone}) — {activeConv.orderTotal}</span>
                        </div>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/35 text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-500/10">
                          Sync Sheets ✓
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Status Bar */}
                  <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400 flex-wrap gap-2">
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Round-robin Phân công · Anti-ban Guard Active
                    </span>
                    <span className="text-[oklch(0.5_0.16_235)] dark:text-sky-400 font-semibold">
                      Live Simulator Connected ✓
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Stats Cards */}
        <div className="pt-2 grid grid-cols-2 md:grid-cols-4 gap-3.5 max-w-[880px] w-full">
          <div className="p-4.5 rounded-[18px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
            <div className="font-extrabold text-[26px] text-[oklch(0.2_0.015_250)] dark:text-white">500+</div>
            <div className="text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Doanh nghiệp tin dùng</div>
          </div>
          <div className="p-4.5 rounded-[18px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
            <div className="font-extrabold text-[26px] text-[oklch(0.2_0.015_250)] dark:text-white">1.2M+</div>
            <div className="text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Tin nhắn xử lý / tháng</div>
          </div>
          <div className="p-4.5 rounded-[18px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
            <div className="font-extrabold text-[26px] text-[oklch(0.5_0.16_235)] dark:text-sky-400">99.8%</div>
            <div className="text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">AI chốt đơn chính xác</div>
          </div>
          <div className="p-4.5 rounded-[18px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
            <div className="font-extrabold text-[26px] text-[oklch(0.5_0.14_150)] dark:text-emerald-400">100%</div>
            <div className="text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Anti-ban Zalo an toàn</div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="py-16 px-6 max-w-[1180px] mx-auto flex flex-col gap-11">
        <div className="text-center flex flex-col gap-2.5 max-w-[600px] mx-auto">
          <div className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[oklch(0.5_0.16_235)] dark:text-sky-400">
            Hệ sinh thái tính năng
          </div>
          <h2 className="font-extrabold text-[34px] m-0 tracking-tight text-[oklch(0.2_0.015_250)] dark:text-white">
            Giải pháp bán hàng &amp; tự động hóa toàn diện
          </h2>
          <p className="text-[13.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 m-0">
            Thiết kế tối ưu cho các shop bán lẻ, doanh nghiệp thương mại điện tử và đội ngũ CSKH chuyên nghiệp.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Card 1: Hộp thư Đa kênh (Span 7) */}
          <div className="md:col-span-7 p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-5.5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="flex gap-2">
                <ZaloBrandIcon className="w-7 h-7 text-[10px]" />
                <FacebookBrandIcon className="w-7 h-7" />
                <TelegramBrandIcon className="w-7 h-7" />
              </div>
              <h3 className="font-extrabold text-[22px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
                Hộp Thư Đa Kênh Tập Trung Facebook, Telegram &amp; Zalo
              </h3>
              <p className="text-[13px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] m-0">
                Đồng bộ tin nhắn từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage &amp; Telegram về một màn hình duy nhất. Phân công sale thông minh bằng thuật toán Round-Robin, gắn nhãn phân loại khách hàng và không bao giờ bỏ sót tin nhắn.
              </p>
            </div>
            <div className="p-3 sm:px-4 rounded-[16px] bg-[oklch(0.975_0.004_250)] dark:bg-slate-800 border border-[oklch(0.9_0.01_250)] dark:border-slate-700 flex items-center justify-between font-mono text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-300">
              <span className="text-[oklch(0.2_0.015_250)] dark:text-slate-100">✓ Phân phối hội thoại đồng đều cho Sale</span>
              <span className="text-[oklch(0.5_0.16_235)] dark:text-sky-400 font-bold">Round-Robin</span>
            </div>
          </div>

          {/* Card 2: Trợ lý AI Persona (Span 5) */}
          <div className="md:col-span-5 p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-5.5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="w-10 h-10 rounded-[12px] bg-[oklch(0.95_0.005_250)] dark:bg-slate-800 flex items-center justify-center text-[17px] text-[oklch(0.5_0.16_235)] dark:text-sky-400">
                ✦
              </div>
              <h3 className="font-extrabold text-[19px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
                Trợ Lý AI Persona 24/7
              </h3>
              <p className="text-[12.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] m-0">
                AI tự học catalog sản phẩm, hiểu tâm lý và phản hồi đúng giọng văn của shop. Tư vấn khách hàng, gửi hình ảnh thực tế và tự động chốt đơn kể cả khi bạn đang ngủ.
              </p>
            </div>
            <span className="self-start px-3.5 py-1.5 rounded-full bg-[oklch(0.55_0.18_235/0.1)] border border-[oklch(0.55_0.18_235/0.2)] text-[oklch(0.5_0.16_235)] dark:text-sky-400 text-[11.5px] font-semibold">
              Tích hợp Claude 3.5 &amp; GPT-4o
            </span>
          </div>

          {/* Card 3: Bộ Giáp Anti-ban (Span 5) */}
          <div className="md:col-span-5 p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-5.5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="w-10 h-10 rounded-[12px] bg-[oklch(0.95_0.005_250)] dark:bg-slate-800 flex items-center justify-center text-[17px] text-[oklch(0.5_0.14_150)] dark:text-emerald-400">
                🛡
              </div>
              <h3 className="font-extrabold text-[19px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
                Bộ Giáp Anti-ban Zalo
              </h3>
              <p className="text-[12.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] m-0">
                Điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học và tự động biến đổi nội dung để bảo vệ 100% tài khoản kinh doanh khỏi bị quét spam.
              </p>
            </div>
            <div className="p-3 rounded-[16px] bg-[oklch(0.975_0.004_250)] dark:bg-slate-800 border border-[oklch(0.9_0.01_250)] dark:border-slate-700 font-mono text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-300 leading-relaxed">
              ✓ Giãn cách ngẫu nhiên 3s – 12s<br />
              ✓ Nghỉ đêm sinh học tự động
            </div>
          </div>

          {/* Card 4: CRM & Google Sheets (Span 7) */}
          <div className="md:col-span-7 p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-5.5 shadow-sm">
            <div className="flex flex-col gap-3.5">
              <div className="w-10 h-10 rounded-[12px] bg-[oklch(0.95_0.005_250)] dark:bg-slate-800 flex items-center justify-center text-[17px]">
                ▤
              </div>
              <h3 className="font-extrabold text-[22px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
                Đồng Bộ CRM, POS &amp; Tự Động Đẩy Đơn Google Sheets
              </h3>
              <p className="text-[13px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] m-0">
                Trích xuất tên khách, số điện thoại, địa chỉ và giá trị đơn hàng ngay trong đoạn chat. Đẩy dữ liệu về Google Sheets hoặc webhook CRM của doanh nghiệp chỉ trong 0.5 giây.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 sm:px-3.5 rounded-[16px] bg-[oklch(0.975_0.004_250)] dark:bg-slate-800 border border-[oklch(0.9_0.01_250)] dark:border-slate-700">
                <div className="font-bold text-[12px] text-[oklch(0.2_0.015_250)] dark:text-slate-100">Webhook POST JSON</div>
                <div className="text-[11px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Kết nối ERP &amp; CRM linh hoạt</div>
              </div>
              <div className="p-3 sm:px-3.5 rounded-[16px] bg-[oklch(0.975_0.004_250)] dark:bg-slate-800 border border-[oklch(0.9_0.01_250)] dark:border-slate-700">
                <div className="font-bold text-[12px] text-[oklch(0.2_0.015_250)] dark:text-slate-100">Google Sheets Sync</div>
                <div className="text-[11px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Đẩy đơn tự động không cần code</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ROI ================= */}
      <section id="roi" className="py-16 px-6 max-w-[960px] mx-auto flex flex-col gap-9">
        <div className="text-center flex flex-col gap-2.5">
          <div className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[oklch(0.5_0.16_235)] dark:text-sky-400">
            Tính toán hiệu quả đầu tư (ROI)
          </div>
          <h2 className="font-extrabold text-[32px] m-0 tracking-tight text-[oklch(0.2_0.015_250)] dark:text-white">
            VieChat giúp bạn tiết kiệm &amp; bứt phá bao nhiêu?
          </h2>
        </div>

        <div className="p-8 rounded-[26px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 shadow-[0_20px_50px_oklch(0.2_0_0/0.06)] grid grid-cols-1 md:grid-cols-2 gap-9 items-center">
          {/* Sliders */}
          <div className="flex flex-col gap-6.5">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-[12.5px] font-bold text-[oklch(0.2_0.015_250)] dark:text-slate-100">
                <span>Số tin nhắn khách hỏi mỗi ngày</span>
                <span className="font-mono text-[oklch(0.5_0.16_235)] dark:text-sky-400 text-[13.5px]">{chatsPerDay}</span>
              </div>
              <input
                type="range"
                min={50}
                max={1500}
                step={50}
                value={chatsPerDay}
                onChange={(e) => setChatsPerDay(Number(e.target.value))}
                className="w-full h-1.5 rounded-full accent-[oklch(0.55_0.18_235)] cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-[12.5px] font-bold text-[oklch(0.2_0.015_250)] dark:text-slate-100">
                <span>Số nhân sự trực chat &amp; CSKH</span>
                <span className="font-mono text-[oklch(0.5_0.16_235)] dark:text-sky-400 text-[13.5px]">{teamMembers}</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={teamMembers}
                onChange={(e) => setTeamMembers(Number(e.target.value))}
                className="w-full h-1.5 rounded-full accent-[oklch(0.55_0.18_235)] cursor-pointer"
              />
            </div>
          </div>

          {/* Results */}
          <div className="p-5.5 rounded-[20px] bg-[oklch(0.975_0.004_250)] dark:bg-slate-950/60 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-[14px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
                <div className="font-mono font-extrabold text-[21px] text-[oklch(0.5_0.16_235)] dark:text-sky-400">
                  {hoursSaved}h
                </div>
                <div className="text-[10.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Tiết kiệm mỗi tháng</div>
              </div>
              <div className="p-3.5 rounded-[14px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 text-center">
                <div className="font-mono font-extrabold text-[21px] text-[oklch(0.5_0.14_150)] dark:text-emerald-400">
                  {costSaved}đ
                </div>
                <div className="text-[10.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-0.5">Tối ưu chi phí nhân sự</div>
              </div>
            </div>

            <div className="p-3 rounded-[14px] bg-[oklch(0.55_0.18_235/0.08)] border border-[oklch(0.55_0.18_235/0.2)] text-[12px] text-center text-[oklch(0.2_0.015_250)] dark:text-slate-200">
              Doanh thu tăng thêm ước tính:{' '}
              <strong className="text-[oklch(0.5_0.16_235)] dark:text-sky-400 font-mono">
                +{extraRevenue}đ / tháng
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PRICING ================= */}
      <section id="pricing" className="py-16 px-6 max-w-[1100px] mx-auto flex flex-col gap-11">
        <div className="text-center flex flex-col gap-2.5 max-w-[560px] mx-auto">
          <div className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[oklch(0.5_0.16_235)] dark:text-sky-400">
            Bảng giá
          </div>
          <h2 className="font-extrabold text-[34px] m-0 tracking-tight text-[oklch(0.2_0.015_250)] dark:text-white">
            Bảng giá minh bạch, linh hoạt
          </h2>
          <p className="text-[13.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 m-0">
            Dùng thử đầy đủ tính năng trong 30 ngày hoàn toàn miễn phí, không yêu cầu thẻ tín dụng.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5.5">
          {/* Plan 1: Free */}
          <div className="p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-6.5 shadow-sm">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-extrabold text-[17px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">Gói Miễn Phí</h3>
                <p className="text-[12px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-1 m-0">Trải nghiệm cá nhân</p>
              </div>
              <div className="font-extrabold text-[30px] text-[oklch(0.2_0.015_250)] dark:text-white">
                0đ <span className="text-[12px] font-normal text-[oklch(0.5_0.01_250)] dark:text-slate-400">/ tháng</span>
              </div>
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-[12.5px] text-[oklch(0.2_0.015_250)] dark:text-slate-200">
                <li className="flex items-center gap-2">✓ 1 Tài khoản Zalo / Facebook / Telegram</li>
                <li className="flex items-center gap-2">✓ Hộp thư hội thoại đa kênh</li>
                <li className="flex items-center gap-2">✓ 100 tin nhắn AI tư vấn / tháng</li>
                <li className="flex items-center gap-2">✓ Thuật toán Anti-ban cơ bản</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="text-center rounded-full border border-[oklch(0.85_0.01_250)] dark:border-slate-700 py-2.5 text-[13px] font-bold text-[oklch(0.2_0.015_250)] dark:text-white hover:bg-[oklch(0.96_0.006_250)] dark:hover:bg-slate-800 transition"
            >
              Đăng ký miễn phí
            </Link>
          </div>

          {/* Plan 2: PRO (Featured) */}
          <div className="p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border-2 border-[oklch(0.55_0.18_235)] flex flex-col justify-between gap-6.5 relative shadow-[0_20px_50px_oklch(0.55_0.18_235/0.15)]">
            <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
              Khuyên dùng
            </span>
            <div className="flex flex-col gap-4 pt-1.5">
              <div>
                <h3 className="font-extrabold text-[17px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">Gói PRO Doanh Nghiệp</h3>
                <p className="text-[12px] text-[oklch(0.5_0.16_235)] dark:text-sky-400 font-semibold mt-1 m-0">Tăng trưởng doanh số nhanh</p>
              </div>
              <div className="font-extrabold text-[30px] text-[oklch(0.2_0.015_250)] dark:text-white">
                499.000đ <span className="text-[12px] font-normal text-[oklch(0.5_0.01_250)] dark:text-slate-400">/ tháng</span>
              </div>
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-[12.5px] text-[oklch(0.2_0.015_250)] dark:text-slate-200">
                <li className="flex items-center gap-2">✓ 5 Tài khoản Zalo, Facebook &amp; Telegram</li>
                <li className="flex items-center gap-2">✓ Không giới hạn hội thoại khách hàng</li>
                <li className="flex items-center gap-2">✓ 5.000 tin nhắn Trợ lý AI Persona / tháng</li>
                <li className="flex items-center gap-2">✓ Thuật toán Anti-ban cao cấp 24/7</li>
                <li className="flex items-center gap-2">✓ Đẩy đơn tự động Google Sheets &amp; CRM</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="text-center rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white py-2.5 text-[13px] font-bold shadow-[0_8px_20px_oklch(0.55_0.18_235/0.3)] hover:opacity-95 transition"
            >
              Dùng thử PRO 30 ngày
            </Link>
          </div>

          {/* Plan 3: Enterprise */}
          <div className="p-8 rounded-[24px] bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 border border-[oklch(0.9_0.01_250)] dark:border-slate-800 flex flex-col justify-between gap-6.5 shadow-sm">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-extrabold text-[17px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">Gói Enterprise</h3>
                <p className="text-[12px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 mt-1 m-0">Doanh nghiệp quy mô lớn</p>
              </div>
              <div className="font-extrabold text-[30px] text-[oklch(0.2_0.015_250)] dark:text-white">
                Liên hệ <span className="text-[12px] font-normal text-[oklch(0.5_0.01_250)] dark:text-slate-400">/ tùy chỉnh</span>
              </div>
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-[12.5px] text-[oklch(0.2_0.015_250)] dark:text-slate-200">
                <li className="flex items-center gap-2">✓ Không giới hạn kết nối kênh</li>
                <li className="flex items-center gap-2">✓ AI Custom Model học dữ liệu riêng</li>
                <li className="flex items-center gap-2">✓ Hỗ trợ kỹ thuật 1:1 chuyên biệt</li>
                <li className="flex items-center gap-2">✓ Cam kết SLA 99.9% Uptime</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="text-center rounded-full border border-[oklch(0.85_0.01_250)] dark:border-slate-700 py-2.5 text-[13px] font-bold text-[oklch(0.2_0.015_250)] dark:text-white hover:bg-[oklch(0.96_0.006_250)] dark:hover:bg-slate-800 transition"
            >
              Liên hệ tư vấn
            </Link>
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section id="faq" className="pt-16 pb-24 px-6 max-w-[760px] mx-auto flex flex-col gap-8">
        <div className="text-center flex flex-col gap-2.5">
          <div className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[oklch(0.5_0.16_235)] dark:text-sky-400">
            FAQ
          </div>
          <h2 className="font-extrabold text-[30px] m-0 tracking-tight text-[oklch(0.2_0.015_250)] dark:text-white">
            Câu hỏi thường gặp
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {FAQS.map((faq, idx) => {
            const isOpen = faqOpen === idx;
            return (
              <div
                key={idx}
                onClick={() => setFaqOpen(isOpen ? null : idx)}
                className={`p-4.5 sm:px-5 rounded-[18px] cursor-pointer border transition-all ${
                  isOpen
                    ? 'border-[oklch(0.8_0.01_250)] dark:border-slate-700 bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 shadow-sm'
                    : 'border-[oklch(0.9_0.01_250)] dark:border-slate-800 bg-[oklch(0.975_0.004_250/0.6)] dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-3.5">
                  <h3 className="text-[14px] font-bold m-0 text-[oklch(0.2_0.015_250)] dark:text-slate-100">{faq.q}</h3>
                  <span className="shrink-0 font-bold text-[16px] text-[oklch(0.5_0.01_250)] dark:text-slate-400">
                    {isOpen ? '−' : '+'}
                  </span>
                </div>
                {isOpen && (
                  <p className="text-[12.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 leading-[1.7] mt-3 pt-3 border-t border-[oklch(0.9_0.01_250)] dark:border-slate-800 m-0">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="py-14 px-6 border-t border-[oklch(0.9_0.01_250)] dark:border-slate-800 bg-[oklch(0.99_0.003_250)] dark:bg-slate-900 text-center flex flex-col gap-7">
        <div className="max-w-[520px] mx-auto flex flex-col gap-4">
          <h2 className="font-extrabold text-[24px] m-0 text-[oklch(0.2_0.015_250)] dark:text-white">
            Sẵn sàng bứt phá doanh số cùng VieChat?
          </h2>
          <p className="text-[12.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400 m-0 leading-[1.7]">
            Đăng ký dùng thử 30 ngày đầy đủ tính năng hoàn toàn miễn phí. Khởi tạo tài khoản chỉ trong 30 giây.
          </p>
          <Link
            href="/register"
            className="self-center rounded-full bg-gradient-to-br from-[oklch(0.55_0.18_235)] to-[oklch(0.62_0.17_210)] text-white font-bold text-[13px] px-6.5 py-3 shadow-[0_8px_20px_oklch(0.55_0.18_235/0.3)] hover:opacity-95 transition"
          >
            Bắt đầu dùng thử ngay
          </Link>
        </div>

        <div className="pt-6 border-t border-[oklch(0.9_0.01_250)] dark:border-slate-800 max-w-[1100px] mx-auto w-full flex items-center justify-between flex-wrap gap-3 font-mono text-[11.5px] text-[oklch(0.5_0.01_250)] dark:text-slate-400">
          <span>© 2026 VieChat SaaS Platform.</span>
          <div className="flex items-center gap-4">
            <Link href="/policy" className="hover:text-[oklch(0.2_0.015_250)] dark:hover:text-white transition">
              Chính sách bảo mật
            </Link>
            <span>·</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="text-[oklch(0.2_0.015_250)] dark:text-white font-bold hover:underline cursor-pointer"
            >
              ↑ TOP
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

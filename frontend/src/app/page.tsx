'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import { PaymentService, PackageInfo } from '@/services/payment.service';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  LayoutDashboard, ArrowRight, Sparkles, Bot, Zap, ShieldCheck,
  CheckCircle2, Users, Send, MessageSquare, BarChart3, Globe,
  Cpu, TrendingUp, Star, ChevronRight, Check, Play, Lock, RefreshCw,
  Layers, MousePointer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// ================= GOOGLE ANTIGRAVITY INTERACTIVE CURSOR PARTICLE CANVAS =================
function AntigravityParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Color palette inspired by Google Antigravity & VieChat Brand
    const colors = [
      '#4285F4', // Google Blue
      '#EA4335', // Google Red
      '#FBBC05', // Google Yellow
      '#34A853', // Google Green
      '#8B5CF6', // Purple
      '#06B6D4', // Cyan
      '#EC4899', // Pink
      '#6366F1', // Indigo
      '#F97316', // Orange
    ];

    interface CursorParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      length: number;
      thickness: number;
      angle: number;
      rotSpeed: number;
      color: string;
      life: number;
      maxLife: number;
      decay: number;
    }

    let particles: CursorParticle[] = [];
    let lastX = -1000;
    let lastY = -1000;

    const spawnParticles = (x: number, y: number, count: number, speedMultiplier = 1) => {
      for (let i = 0; i < count; i++) {
        const spreadAngle = Math.random() * Math.PI * 2;
        const speed = (1.5 + Math.random() * 4.5) * speedMultiplier;
        const length = 7 + Math.random() * 8; // Pill length 7px - 15px
        const thickness = 2.5 + Math.random() * 2; // Pill thickness 2.5px - 4.5px

        particles.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed,
          length,
          thickness,
          angle: spreadAngle,
          rotSpeed: (Math.random() - 0.5) * 0.18,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1.0,
          maxLife: 1.0,
          decay: 0.02 + Math.random() * 0.015,
        });
      }

      // Cap max particles to ensure 60fps buttery smoothness
      if (particles.length > 250) {
        particles = particles.slice(particles.length - 250);
      }
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);

      // Only spawn when mouse is actually moving
      if (dist > 8) {
        const spawnCount = Math.min(Math.floor(dist / 8), 4);
        spawnParticles(e.clientX, e.clientY, spawnCount, 0.9);
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const handleClick = (e: MouseEvent) => {
      // Celebratory burst on click
      spawnParticles(e.clientX, e.clientY, 24, 1.8);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleClick);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.angle += p.rotSpeed;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = Math.max(0, p.life);
        const currentLength = Math.max(2, p.length * (0.4 + p.life * 0.6));
        const currentThickness = Math.max(1.5, p.thickness * (0.4 + p.life * 0.6));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-currentLength / 2, -currentThickness / 2, currentLength, currentThickness, currentThickness / 2);
        } else {
          ctx.rect(-currentLength / 2, -currentThickness / 2, currentLength, currentThickness);
        }
        ctx.fill();

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-30 w-full h-full"
    />
  );
}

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
      <div className="relative z-20 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

// ================= AUTHENTIC PLATFORM LOGO COMPONENTS =================
function ZaloBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[8px] bg-[#0068FF] text-white flex items-center justify-center font-black text-[9px] select-none shrink-0 shadow-xs ${className}`}>
      Zalo
    </div>
  );
}

function FacebookBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[8px] bg-[#0084FF] text-white flex items-center justify-center shrink-0 shadow-xs ${className}`}>
      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
        <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.209V22l3.37-1.85c.915.253 1.888.39 2.895.39 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.05 12.433l-2.673-2.853-5.215 2.853 5.736-6.088 2.742 2.853 5.146-2.853-5.736 6.088z" />
      </svg>
    </div>
  );
}

function TelegramBrandIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <div className={`rounded-[8px] bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow-xs ${className}`}>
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

  // Global Interactive Mouse Pointer Position State
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const [isMouseActive, setIsMouseActive] = useState(false);

  // ROI Sliders
  const [chatsPerDay, setChatsPerDay] = useState(250);
  const [teamMembers, setTeamMembers] = useState(4);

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

  const hoursSaved = Math.round(chatsPerDay * 0.08 * 30);
  const costSaved = Math.round(teamMembers * 7500000 * 0.45).toLocaleString('vi-VN');
  const extraRevenue = Math.round(chatsPerDay * 30 * 0.06 * 500000).toLocaleString('vi-VN');

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans relative overflow-x-hidden transition-colors duration-200">
      
      {/* ================= GOOGLE ANTIGRAVITY PARTICLE CANVAS BACKGROUND ================= */}
      <AntigravityParticleCanvas />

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
      <div className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <header className="pointer-events-auto max-w-[980px] w-full bg-background/90 dark:bg-slate-900/90 backdrop-blur-xl border border-border rounded-full shadow-lg shadow-primary/5 px-6 h-14 flex items-center justify-between transition-all">
          <Link href="/" className="flex items-center gap-2.5 no-underline group shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-sky-500 p-0.5 shadow-xs group-hover:scale-105 transition-transform">
              <img
                src="/images/logo-vichat-Photoroom.png"
                alt="VieChat Logo"
                className="w-full h-full object-contain rounded-[10px] bg-background"
              />
            </div>
            <span className="font-extrabold text-[16px] tracking-tight text-foreground">
              VieChat
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              v2.0
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-semibold text-muted-foreground">
            <a href="#playground" className="hover:text-foreground transition-colors no-underline">
              Trải nghiệm Live
            </a>
            <a href="#features" className="hover:text-foreground transition-colors no-underline">
              Tính năng
            </a>
            <a href="#deepdive" className="hover:text-foreground transition-colors no-underline">
              Công nghệ AI
            </a>
            <a href="#roi" className="hover:text-foreground transition-colors no-underline">
              Tính ROI
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors no-underline">
              Bảng giá
            </a>
            <a href="#faq" className="hover:text-foreground transition-colors no-underline">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {isLoggedIn ? (
              <Button asChild size="sm" className="rounded-full bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white text-[12.5px] font-bold px-4 h-9 shadow-md shadow-primary/20">
                <Link href="/dashboard">
                  <LayoutDashboard className="w-3.5 h-3.5 mr-1" />
                  <span>Dashboard ↗</span>
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-full bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white text-[12.5px] font-bold px-4 h-9 shadow-md shadow-primary/20">
                <Link href="/register">
                  <span>Dùng thử miễn phí</span>
                </Link>
              </Button>
            )}
          </div>
        </header>
      </div>

      {/* ================= SECTION 1: HERO & COCKPIT PLAYGROUND ================= */}
      <section className="relative z-20 pt-32 pb-16 px-6 max-w-[1240px] mx-auto text-center flex flex-col items-center gap-7">
        
        {/* Tagline Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card/90 border border-border font-mono text-[12px] shadow-xs backdrop-blur-md hover:border-primary/40 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-foreground font-medium">Trợ lý AI bán hàng đa kênh cho Zalo, Facebook &amp; Telegram</span>
        </div>

        {/* 2-Column Hero Title + Subtitle */}
        <div className="max-w-[1080px] grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-10 items-center text-left">
          <h1 className="font-black text-[34px] sm:text-[40px] md:text-[46px] leading-[1.15] tracking-tight m-0 text-foreground">
            Hộp thư bán hàng đa kênh &amp;
            <span className="bg-gradient-to-r from-primary via-indigo-500 to-sky-500 bg-clip-text text-transparent">
              {' '}tự động hóa chốt đơn với AI
            </span>
          </h1>

          <p className="text-[14px] text-muted-foreground leading-[1.7] m-0">
            Gom toàn bộ hội thoại từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage &amp; Telegram về một giao diện tập trung. Tích hợp Trợ lý AI tư vấn theo catalog shop, chốt đơn 24/7 và bộ giáp <strong className="text-foreground font-semibold">Anti-ban bảo vệ an toàn 100% tài khoản</strong>.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex items-center gap-3.5 flex-wrap justify-center pt-2">
          <Button asChild size="lg" className="rounded-full bg-gradient-to-r from-primary via-indigo-600 to-sky-600 hover:opacity-95 text-white font-bold text-[14px] px-8 h-12 shadow-lg shadow-primary/25 cursor-pointer">
            <Link href={isLoggedIn ? '/dashboard' : '/register'}>
              <span>{isLoggedIn ? 'Vào Dashboard quản trị' : 'Bắt đầu dùng thử miễn phí 30 ngày'}</span>
            </Link>
          </Button>

          <Button asChild variant="outline" size="lg" className="rounded-full border-border bg-card/80 backdrop-blur-md text-foreground font-bold text-[13.5px] px-6 h-12 gap-2 shadow-xs cursor-pointer hover:border-primary/40">
            <a href="#playground">
              <Play className="w-3.5 h-3.5 text-primary fill-primary" />
              <span>Trải nghiệm Live Demo</span>
            </a>
          </Button>
        </div>

        {/* Floating Platform Sync Badges with Official Logos */}
        <div className="flex items-center justify-center gap-4 pt-4 flex-wrap">
          <span className="text-[12px] font-semibold text-muted-foreground font-mono">
            Đồng bộ hội thoại trực tiếp từ:
          </span>
          <div className="flex items-center gap-3">
            {/* Zalo Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#0068FF] flex items-center justify-center text-white font-black text-[12px] shadow-md shadow-blue-500/30 hover:scale-110 transition-transform cursor-default"
              style={{ animation: 'floatY 3s ease-in-out infinite' }}
            >
              Zalo
            </div>

            {/* Facebook Messenger Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#0084FF] flex items-center justify-center text-white shadow-md shadow-blue-600/30 hover:scale-110 transition-transform cursor-default"
              style={{ animation: 'floatY 3s ease-in-out 0.3s infinite' }}
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.209V22l3.37-1.85c.915.253 1.888.39 2.895.39 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.05 12.433l-2.673-2.853-5.215 2.853 5.736-6.088 2.742 2.853 5.146-2.853-5.736 6.088z" />
              </svg>
            </div>

            {/* Telegram Icon */}
            <div
              className="w-10 h-10 rounded-[12px] bg-[#229ED9] flex items-center justify-center text-white shadow-md shadow-sky-500/30 hover:scale-110 transition-transform cursor-default"
              style={{ animation: 'floatY 3s ease-in-out 0.6s infinite' }}
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
            </div>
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
                    <span className="font-bold text-foreground">inbox.viechat.vn</span>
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
                            {c.channel === 'zalo' && <ZaloBrandIcon className="w-4 h-4 text-[7px]" />}
                            {c.channel === 'facebook' && <FacebookBrandIcon className="w-4 h-4" />}
                            {c.channel === 'telegram' && <TelegramBrandIcon className="w-4 h-4" />}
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
                              <div className="text-[11px] text-primary font-extrabold mt-0.5">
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
      <section className="w-full border-y border-border bg-muted/40 backdrop-blur-md py-12 relative z-20 overflow-hidden">
        <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-1">
            <div className="font-extrabold text-3xl sm:text-4xl tracking-tight text-foreground">500+</div>
            <div className="text-xs text-muted-foreground font-medium">Doanh nghiệp &amp; chủ shop tin dùng</div>
          </div>
          <div className="space-y-1">
            <div className="font-extrabold text-3xl sm:text-4xl tracking-tight text-foreground">1.5M+</div>
            <div className="text-xs text-muted-foreground font-medium">Tin nhắn xử lý đa kênh mỗi tháng</div>
          </div>
          <div className="space-y-1">
            <div className="font-extrabold text-3xl sm:text-4xl tracking-tight text-primary">99.8%</div>
            <div className="text-xs text-muted-foreground font-medium">Độ chính xác tư vấn &amp; chốt đơn</div>
          </div>
          <div className="space-y-1">
            <div className="font-extrabold text-3xl sm:text-4xl tracking-tight text-emerald-500">100%</div>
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
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight text-foreground">
            Giải pháp bán hàng &amp; tự động hóa toàn diện
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Thiết kế chuyên sâu cho các shop bán lẻ, doanh nghiệp thương mại điện tử và đội ngũ CSKH chuyên nghiệp.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Card 1: Hộp thư Đa kênh (Span 7) */}
          <SpotlightCard
            className="md:col-span-7 p-8 rounded-3xl bg-card border border-border shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(99, 102, 241, 0.15)"
          >
            <div className="space-y-4">
              <div className="flex gap-2.5">
                <ZaloBrandIcon className="w-8 h-8 text-[11px]" />
                <FacebookBrandIcon className="w-8 h-8" />
                <TelegramBrandIcon className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-2xl tracking-tight text-foreground group-hover:text-primary transition-colors">
                Hộp Thư Đa Kênh Tập Trung Zalo, Facebook &amp; Telegram
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Đồng bộ tin nhắn từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage &amp; Telegram về một màn hình duy nhất. Phân công sale thông minh bằng thuật toán Round-Robin, gắn nhãn phân loại khách hàng và không bao giờ bỏ sót tin nhắn.
              </p>
            </div>
            <div className="p-3.5 px-4 rounded-2xl bg-muted/60 border border-border flex items-center justify-between font-mono text-xs mt-6">
              <span className="text-foreground font-medium">✓ Phân phối hội thoại đồng đều cho Sale</span>
              <Badge className="bg-primary text-primary-foreground font-bold">Round-Robin</Badge>
            </div>
          </SpotlightCard>

          {/* Card 2: Trợ lý AI Persona (Span 5) */}
          <SpotlightCard
            className="md:col-span-5 p-8 rounded-3xl bg-card border border-border shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(168, 85, 247, 0.18)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-xl tracking-tight text-foreground group-hover:text-primary transition-colors">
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
            className="md:col-span-5 p-8 rounded-3xl bg-card border border-border shadow-sm group hover:border-emerald-500/40"
            spotlightColor="rgba(16, 185, 129, 0.18)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-xl tracking-tight text-foreground group-hover:text-emerald-500 transition-colors">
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
            className="md:col-span-7 p-8 rounded-3xl bg-card border border-border shadow-sm group hover:border-primary/40"
            spotlightColor="rgba(56, 189, 248, 0.16)"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-2xl tracking-tight text-foreground group-hover:text-primary transition-colors">
                Đồng Bộ CRM, POS &amp; Tự Động Đẩy Đơn Google Sheets
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Trích xuất tên khách, số điện thoại, địa chỉ và giá trị đơn hàng ngay trong đoạn chat. Đẩy dữ liệu về Google Sheets hoặc webhook CRM của doanh nghiệp chỉ trong 0.5 giây.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
              <div className="p-3.5 rounded-2xl bg-muted/60 border border-border">
                <div className="font-bold text-xs text-foreground">Webhook POST JSON</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Kết nối ERP, KiotViet, Sapo linh hoạt</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-muted/60 border border-border">
                <div className="font-bold text-xs text-foreground">Google Sheets Realtime</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Đẩy đơn tự động không cần lập trình</div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ================= SECTION 4: FULL-WIDTH CONTRAST STRIP — AI DEEP DIVE ================= */}
      <section id="deepdive" className="w-full bg-slate-900 text-white dark:bg-slate-900/90 py-24 border-y border-slate-800 relative overflow-hidden z-20">
        <div className="absolute -top-40 right-10 w-96 h-96 bg-primary/20 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-40 left-10 w-96 h-96 bg-sky-500/20 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge className="bg-primary/20 text-sky-300 border-primary/40 font-mono text-xs">
              ⚡ Công nghệ Deep Intelligence
            </Badge>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
              Khách hàng nhắn tin bất kỳ lúc nào, <span className="bg-gradient-to-r from-sky-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">AI chốt đơn ngay lập tức</span>.
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              VieChat AI không chỉ đơn thuần là chatbot trả lời mẫu có sẵn. Chúng tôi huấn luyện mô hình ngôn ngữ lớn (LLM) hiểu ngữ cảnh thương mại, đọc hiểu hình ảnh sản phẩm gửi từ khách hàng, xử lý khiếu nại và chuyển đổi khách vãng lai thành đơn hàng thực thụ.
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

      {/* ================= SECTION 5: ROI CALCULATOR ================= */}
      <section id="roi" className="py-24 px-6 max-w-[1020px] mx-auto flex flex-col gap-10 relative z-20">
        <div className="text-center flex flex-col gap-2.5">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
            Tính toán hiệu quả đầu tư (ROI)
          </Badge>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight text-foreground">
            VieChat giúp bạn tiết kiệm &amp; bứt phá bao nhiêu?
          </h2>
        </div>

        <SpotlightCard
          className="p-8 sm:p-10 rounded-3xl bg-card border border-border shadow-xl grid grid-cols-1 md:grid-cols-2 gap-10 items-center"
          spotlightColor="rgba(99, 102, 241, 0.15)"
        >
          {/* Sliders */}
          <div className="flex flex-col gap-7">
            <div className="flex flex-col gap-2.5">
              <div className="flex justify-between text-xs font-bold text-foreground">
                <span>Số tin nhắn khách hỏi mỗi ngày</span>
                <span className="font-mono text-primary text-sm font-extrabold">{chatsPerDay} tin/ngày</span>
              </div>
              <input
                type="range"
                min={50}
                max={1500}
                step={50}
                value={chatsPerDay}
                onChange={(e) => setChatsPerDay(Number(e.target.value))}
                className="w-full h-2 rounded-full accent-primary cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex justify-between text-xs font-bold text-foreground">
                <span>Số nhân sự trực chat &amp; CSKH</span>
                <span className="font-mono text-primary text-sm font-extrabold">{teamMembers} nhân sự</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={teamMembers}
                onChange={(e) => setTeamMembers(Number(e.target.value))}
                className="w-full h-2 rounded-full accent-primary cursor-pointer"
              />
            </div>
          </div>

          {/* Results */}
          <div className="p-6 rounded-2xl bg-muted/50 border border-border flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-card border border-border text-center">
                <div className="font-mono font-extrabold text-2xl text-primary">
                  {hoursSaved}h
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Tiết kiệm mỗi tháng</div>
              </div>
              <div className="p-4 rounded-xl bg-card border border-border text-center">
                <div className="font-mono font-extrabold text-2xl text-emerald-500">
                  {costSaved}đ
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Tối ưu chi phí nhân sự</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 text-xs text-center text-foreground">
              Doanh thu tăng thêm ước tính:{' '}
              <strong className="text-primary font-mono text-sm block sm:inline mt-1 sm:mt-0">
                +{extraRevenue}đ / tháng
              </strong>
            </div>
          </div>
        </SpotlightCard>
      </section>

      {/* ================= SECTION 6: PRICING (CONTAINED 1180px) ================= */}
      <section id="pricing" className="py-24 px-6 max-w-[1180px] mx-auto flex flex-col gap-12 relative z-20">
        <div className="text-center flex flex-col gap-3 max-w-[580px] mx-auto">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
            Bảng giá minh bạch
          </Badge>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight text-foreground">
            Bảng giá minh bạch, linh hoạt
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

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* Plan 1: Free */}
              <SpotlightCard
                className="p-8 rounded-3xl bg-card border border-border shadow-sm hover:border-border/90"
                spotlightColor="rgba(148, 163, 184, 0.15)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-extrabold text-lg text-foreground">Gói Miễn Phí</h3>
                    <p className="text-xs text-muted-foreground mt-1">Trải nghiệm cá nhân</p>
                  </div>
                  <div className="font-extrabold text-3xl text-foreground">
                    {freePriceText} <span className="text-xs font-normal text-muted-foreground">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground">
                    <li className="flex items-center gap-2">✓ {freePkg ? freePkg.maxZaloAccounts : 1} Tài khoản Zalo / Facebook / Telegram</li>
                    <li className="flex items-center gap-2">✓ Hộp thư hội thoại đa kênh</li>
                    <li className="flex items-center gap-2">
                      ✓ {freePkg && typeof freePkg.featureFlags === 'object' && (freePkg.featureFlags as Record<string, unknown>)?.aiMessagesLimit
                        ? String((freePkg.featureFlags as Record<string, unknown>).aiMessagesLimit)
                        : '100'} tin nhắn AI tư vấn / tháng
                    </li>
                    <li className="flex items-center gap-2">✓ Thuật toán Anti-ban cơ bản</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-bold text-xs h-10 mt-6">
                  <Link href="/register">Đăng ký miễn phí</Link>
                </Button>
              </SpotlightCard>

              {/* Plan 2: PRO (Featured) */}
              <SpotlightCard
                className="p-8 rounded-3xl bg-card border-2 border-primary relative shadow-xl shadow-primary/15 scale-105"
                spotlightColor="rgba(99, 102, 241, 0.22)"
              >
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-0.5">
                  Khuyên dùng
                </Badge>
                <div className="space-y-4 pt-1">
                  <div>
                    <h3 className="font-extrabold text-lg text-foreground">Gói PRO Doanh Nghiệp</h3>
                    <p className="text-xs text-primary font-bold mt-1">Tăng trưởng doanh số nhanh</p>
                  </div>
                  <div className="font-extrabold text-3xl text-foreground">
                    {proPriceText} <span className="text-xs font-normal text-muted-foreground">/ tháng</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground font-medium">
                    <li className="flex items-center gap-2">
                      ✓ {proPkg && proPkg.maxZaloAccounts > 0 ? proPkg.maxZaloAccounts : 5} Tài khoản Zalo, Facebook &amp; Telegram
                    </li>
                    <li className="flex items-center gap-2">✓ Không giới hạn hội thoại khách hàng</li>
                    <li className="flex items-center gap-2">
                      ✓ {proPkg && typeof proPkg.featureFlags === 'object' && (proPkg.featureFlags as Record<string, unknown>)?.aiMessagesLimit
                        ? Number((proPkg.featureFlags as Record<string, unknown>).aiMessagesLimit).toLocaleString('vi-VN')
                        : '5.000'} tin nhắn Trợ lý AI Persona / tháng
                    </li>
                    <li className="flex items-center gap-2">
                      ✓ Thuật toán Anti-ban {proPkg && typeof proPkg.featureFlags === 'object' && (proPkg.featureFlags as Record<string, unknown>)?.antiban === 'basic' ? 'cơ bản' : 'cao cấp 24/7'}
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
                className="p-8 rounded-3xl bg-card border border-border shadow-sm hover:border-border/90"
                spotlightColor="rgba(56, 189, 248, 0.18)"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-extrabold text-lg text-foreground">Gói Enterprise</h3>
                    <p className="text-xs text-muted-foreground mt-1">Doanh nghiệp quy mô lớn</p>
                  </div>
                  <div className="font-extrabold text-3xl text-foreground">
                    {enterprisePriceText} <span className="text-xs font-normal text-muted-foreground">/ tùy chỉnh</span>
                  </div>
                  <ul className="list-none m-0 p-0 space-y-3 text-xs text-foreground">
                    <li className="flex items-center gap-2">✓ Không giới hạn kết nối kênh</li>
                    <li className="flex items-center gap-2">✓ AI Custom Model học dữ liệu riêng</li>
                    <li className="flex items-center gap-2">✓ Hỗ trợ kỹ thuật 1:1 chuyên biệt</li>
                    <li className="flex items-center gap-2">✓ Cam kết SLA 99.9% Uptime</li>
                  </ul>
                </div>
                <Button asChild variant="outline" className="w-full rounded-xl font-bold text-xs h-10 mt-6">
                  <Link href="/register">Liên hệ tư vấn</Link>
                </Button>
              </SpotlightCard>
            </div>
          );
        })()}
      </section>

      {/* ================= SECTION 7: FAQ ================= */}
      <section id="faq" className="py-20 px-6 max-w-[820px] mx-auto flex flex-col gap-8 relative z-20">
        <div className="text-center flex flex-col gap-2.5">
          <Badge variant="outline" className="self-center bg-primary/10 text-primary border-primary/20 font-mono text-[11px] uppercase tracking-wider py-1 px-3">
            FAQ
          </Badge>
          <h2 className="font-extrabold text-3xl tracking-tight text-foreground">
            Câu hỏi thường gặp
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
                    ? 'border-primary/40 bg-card shadow-sm'
                    : 'border-border bg-card/60 hover:bg-card hover:border-border/90'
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
      </section>

      {/* ================= SECTION 8: FULL-WIDTH PRE-FOOTER CTA HORIZON ================= */}
      <section className="w-full bg-gradient-to-b from-transparent via-primary/5 to-primary/15 border-t border-border py-24 px-6 text-center relative z-20 overflow-hidden">
        <div className="max-w-[650px] mx-auto flex flex-col items-center gap-6">
          <Badge variant="outline" className="bg-background/80 border-primary/30 text-primary font-bold text-xs gap-1.5 px-3 py-1 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" /> Khởi tạo ngay trong 30 giây
          </Badge>

          <h2 className="font-black text-3xl sm:text-4xl md:text-5xl tracking-tight text-foreground leading-tight">
            Sẵn sàng bứt phá doanh số cùng <span className="bg-gradient-to-r from-primary to-sky-500 bg-clip-text text-transparent">VieChat</span>?
          </h2>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Đăng ký dùng thử 30 ngày đầy đủ tính năng PRO hoàn toàn miễn phí. Không cần thẻ ngân hàng, không ràng buộc.
          </p>

          <Button asChild size="lg" className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-8 h-12 shadow-xl shadow-primary/25 cursor-pointer">
            <Link href="/register">
              <span>Bắt đầu dùng thử miễn phí 30 ngày</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ================= SECTION 9: FOOTER (FULL-WIDTH) ================= */}
      <footer className="w-full py-12 px-6 border-t border-border bg-card text-center flex flex-col gap-6 relative z-20">
        <div className="max-w-[1240px] mx-auto w-full flex items-center justify-between flex-wrap gap-4 font-mono text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="VieChat Logo"
              className="w-5 h-5 object-contain rounded-md"
            />
            <span>© 2026 VieChat SaaS Platform. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/policy" className="hover:text-foreground transition">
              Chính sách bảo mật
            </Link>
            <span>·</span>
            <Link href="/login" className="hover:text-foreground transition">
              Đăng nhập
            </Link>
            <span>·</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="text-foreground font-bold hover:underline cursor-pointer"
            >
              ↑ Về đầu trang
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import ClayBlobBackground from '@/components/ui/ClayBlobBackground';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  ShieldCheck, ArrowRight, MessageSquare, Bot, ShieldAlert, BarChart3,
  CheckCircle2, Star, Sparkles, Zap, Users, Check,
  ChevronDown, ChevronUp, ArrowUpRight, HelpCircle, LayoutDashboard,
} from 'lucide-react';

const faqList = [
  {
    q: 'VieChat có bảo vệ tài khoản Zalo khỏi bị khóa không (Anti-ban)?',
    a: 'Có! VieChat tích hợp sẵn bộ thuật toán Anti-ban độc quyền: tự động điều tiết tần suất gửi tin, phân bổ giờ làm việc, giới hạn dồn tin (burst guard) và cảnh báo sớm trên Inbox giúp tài khoản Zalo của bạn luôn an toàn.',
  },
  {
    q: 'Tôi có cần biết lập trình để cài đặt Trợ lý AI không?',
    a: 'Hoàn toàn không! Bạn chỉ cần gõ yêu cầu hoặc tài liệu sản phẩm vào trình chỉnh sửa Persona, AI của VieChat (hỗ trợ Claude, OpenAI & Gemini) sẽ tự động học và trả lời khách hàng chuẩn giọng văn shop của bạn.',
  },
  {
    q: 'VieChat có đẩy đơn trực tiếp về CRM hoặc Google Sheet của tôi được không?',
    a: 'Rất dễ dàng! Bạn chỉ cần khai báo URL của website/CRM (POST JSON) hoặc chọn kết nối Google Sheet không cần lập trình. Mỗi khi tạo đơn từ chat, hệ thống tự động đẩy đơn về endpoint của bạn.',
  },
  {
    q: 'Thời gian dùng thử miễn phí kéo dài bao lâu?',
    a: 'Bạn được trải nghiệm đầy đủ 100% tính năng của gói PRO hoàn toàn miễn phí trong 30 ngày đầu tiên mà không cần nhập thông tin thẻ tín dụng.',
  },
];

export default function PublicLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(AuthService.isAuthenticated());
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-violet-600 selection:text-white relative overflow-hidden transition-colors duration-200">
      <ClayBlobBackground />

      {/* ================= HEADER NAVBAR ================= */}
      <header className="sticky top-4 z-50 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-sm px-6 h-20 flex items-center justify-between transition-all">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3.5 no-underline group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/25 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                VieChat
              </div>
              <div className="text-[10px] font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase mt-1">
                PLATFORM BÁN HÀNG & AI ĐA KÊNH
              </div>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-3.5 lg:gap-6 text-xs font-bold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Ứng dụng
            </a>
            <a href="#ai-solution" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Giải pháp AI
            </a>
            <a href="#antiban" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Anti-ban
            </a>
            <a href="#pricing" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Bảng giá
            </a>
            <a href="#faq" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Hỏi đáp FAQ
            </a>
            <Link href="/policy" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Quyền riêng tư
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold transition-all no-underline shadow-md shadow-violet-600/25 flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Vào trang quản trị</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors no-underline"
                >
                  Đăng nhập
                </Link>

                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold transition-all no-underline shadow-md shadow-violet-600/25 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Dùng thử miễn phí</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section className="relative pt-16 pb-24 md:pt-24 md:pb-32">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
          {/* Badge Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-50 dark:bg-violet-950/50 border border-violet-200/80 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold shadow-xs">
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span>Nền tảng Tự động hóa Bán hàng & Trợ lý AI Đa kênh Thế hệ mới</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.15]">
            Quản lý tin nhắn tập trung &{' '}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-rose-600 dark:from-violet-400 dark:via-indigo-300 dark:to-rose-400 bg-clip-text text-transparent">
              bứt phá doanh số với AI
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-3xl mx-auto">
            VieChat tự động hóa 100% quy trình tư vấn Zalo, Facebook Fanpage & Instagram DM. Tự động trả lời comment, chốt đơn tức thì và tích hợp bộ công cụ Anti-ban bảo vệ tài khoản cá nhân.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
            <Link
              href={isLoggedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-sm transition-all no-underline shadow-lg shadow-violet-600/30 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {isLoggedIn ? (
                <>
                  <LayoutDashboard className="w-5 h-5" />
                  <span>Vào trang quản trị ngay</span>
                </>
              ) : (
                <span>Bắt đầu dùng thử miễn phí 30 ngày</span>
              )}
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#ai-solution"
              className="w-full sm:w-auto px-7 py-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm border border-slate-200 dark:border-slate-800 transition-all no-underline shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Xem Demo Giải Pháp</span>
              <ArrowUpRight className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </a>
          </div>

          {/* Stat Orbs Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 max-w-4xl mx-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-2.5">
                <Users className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">500+</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Doanh nghiệp tin dùng</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-2.5">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">1.2M+</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Tin nhắn xử lý / tháng</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-2.5">
                <Bot className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">99.9%</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">AI Trả lời chính xác</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">100%</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">An toàn Anti-ban Zalo</div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES / BENTO GRID ================= */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-bold">
            <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>TÍNH NĂNG NỔI BẬT</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Hệ sinh thái tự động hóa bán hàng toàn diện
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto">
            Tất cả công cụ bạn cần để quản lý hàng nghìn cuộc hội thoại, tối ưu nhân sự và tăng gấp 3 lần tỷ lệ chốt đơn.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Hộp thư Đa kênh */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800 flex items-center justify-center font-bold">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                Hộp thư Đa kênh Tập trung Zalo & Meta
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Đồng bộ 100% tin nhắn từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage & Instagram DM về một giao diện duy nhất. Phân công sale tự động, gắn tag phân loại và không bao giờ bỏ sót tin nhắn khách hàng.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-4 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold">
                <span className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Hộp thư trực tuyến
                </span>
                <span>Zalo Cá nhân · Đã chốt 2 đơn</span>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between shadow-xs">
                <span>"Shop ơi tư vấn cho mình gói dịch vụ VieChat Pro với!"</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px]">Vừa xong</span>
              </div>
            </div>
          </div>

          {/* Card 2: AI Assistant */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800 flex items-center justify-center font-bold">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                Trợ lý AI Persona 24/7
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                AI tự học tài liệu sản phẩm, hiểu sâu tâm lý khách hàng và phản hồi chính xác giọng văn shop. Tư vấn & tự động chốt đơn kể cả khi bạn đang ngủ.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-center">
              <span className="text-xs font-bold text-violet-700 dark:text-violet-300">Tích hợp sẵn Claude 3.5 & OpenAI GPT-4o</span>
            </div>
          </div>

          {/* Card 3: Anti-ban Protection */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center font-bold">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                Thuật toán Anti-ban Khóa Zalo
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Hệ thống điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học và biến đổi nội dung tin nhắn tránh bị hệ thống quét spam.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Bảo vệ 100% tài khoản Zalo bán hàng
            </div>
          </div>

          {/* Card 4: Tự động hóa CRM & Sheet */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                Đồng bộ CRM & Tự động Đẩy đơn Google Sheets
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Tự động trích xuất tên khách hàng, số điện thoại, địa chỉ và giá trị đơn hàng ngay trong đoạn chat. Đẩy dữ liệu về Google Sheets hoặc webhook CRM của doanh nghiệp trong 0.5 giây.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-base font-extrabold text-violet-700 dark:text-violet-400">Webhook POST</div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Kết nối API CRM linh hoạt</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">Google Sheets</div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Đẩy đơn không lập trình</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PRICING SECTION ================= */}
      <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold">
            <Star className="w-4 h-4 text-amber-500" />
            <span>BẢNG GIÁ MINH BẠCH</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Chọn gói dịch vụ phù hợp với quy mô shop
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto">
            Không chi phí ẩn, dùng thử đầy đủ tính năng trong 30 ngày hoàn toàn miễn phí.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
          {/* Plan 1: Miễn phí */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">Gói Miễn Phí</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Dành cho shop cá nhân trải nghiệm</p>
              </div>

              <div className="text-3xl font-black text-slate-900 dark:text-slate-100">
                0 VNĐ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tháng</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 1 Tài khoản Zalo / Facebook
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Hộp thư hội thoại đa kênh
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 100 tin nhắn AI tư vấn / tháng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Thuật toán Anti-ban cơ bản
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs text-center transition-all no-underline border border-slate-200 dark:border-slate-700"
            >
              ĐĂNG KÝ MIỄN PHÍ
            </Link>
          </div>

          {/* Plan 2: PRO */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-violet-600 dark:border-violet-500 shadow-xl flex flex-col justify-between space-y-8 relative scale-105 z-10">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
              🔥 ĐƯỢC CHỌN NHIỀU NHẤT
            </div>

            <div className="space-y-5 pt-1">
              <div>
                <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">Gói PRO Doanh Nghiệp</h3>
                <p className="text-xs text-violet-600 dark:text-violet-400 font-bold mt-1">Dành cho shop bán hàng tăng trưởng nhanh</p>
              </div>

              <div className="text-4xl font-black text-violet-700 dark:text-violet-400">
                499.000 VNĐ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tháng</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 5 Tài khoản Zalo & Facebook Fanpage
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Không giới hạn hội thoại khách hàng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 5.000 tin nhắn Trợ lý AI Persona / tháng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Thuật toán Anti-ban cao cấp 24/7
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Đẩy đơn tự động Google Sheets & CRM Webhook
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs text-center transition-all no-underline shadow-md shadow-violet-600/25"
            >
              DÙNG THỬ PRO 30 NGÀY MIỄN PHÍ
            </Link>
          </div>

          {/* Plan 3: Enterprise */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">Gói Enterprise</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Dành cho chuỗi cửa hàng & Doanh nghiệp lớn</p>
              </div>

              <div className="text-3xl font-black text-slate-900 dark:text-slate-100">
                Liên hệ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tùy chỉnh</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Không giới hạn kết nối kênh
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> AI Custom Model học dữ liệu riêng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Hỗ trợ kỹ thuật 1:1 tận nơi
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Cam kết SLA 99.9% uptime
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs text-center transition-all no-underline border border-slate-200 dark:border-slate-700"
            >
              LIÊN HỆ TƯ VẤN
            </Link>
          </div>
        </div>
      </section>

      {/* ================= FAQ ACCORDION ================= */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-400 text-xs font-bold">
            <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>CÂU HỎI THƯỜNG GẶP</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Giải đáp thắc mắc về VieChat
          </h2>
        </div>

        <div className="space-y-3">
          {faqList.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className={`transition-all rounded-2xl cursor-pointer p-5 border ${
                  isOpen
                    ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 shadow-md'
                    : 'bg-white/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {faq.q}
                  </h3>
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {isOpen && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed pt-3 border-t border-slate-100 dark:border-slate-800 mt-3">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= FOOTER CTA ================= */}
      <footer className="py-16 border-t border-slate-200 dark:border-slate-800 text-center space-y-8 bg-white dark:bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-violet-500/25 mx-auto">
            <ShieldCheck className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            Sẵn sàng bứt phá doanh số cùng VieChat?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-medium max-w-xl mx-auto">
            Đăng ký dùng thử 30 ngày hoàn toàn miễn phí. Khởi tạo tài khoản chỉ trong 30 giây.
          </p>

          <Link
            href="/register"
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-sm transition-all no-underline shadow-lg shadow-violet-600/30"
          >
            <span>BẮT ĐẦU DÙNG THỬ NGAY</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-bold pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-4 flex-wrap">
          <span>© 2026 VieChat SaaS Platform. All rights reserved.</span>
          <span>•</span>
          <Link href="/policy" className="text-violet-600 dark:hover:text-violet-400 hover:underline">
            Chính sách quyền riêng tư
          </Link>
        </div>
      </footer>
    </div>
  );
}

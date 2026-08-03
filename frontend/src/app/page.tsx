'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import {
  ShieldCheck, ArrowRight, MessageSquare, Bot, ShieldAlert, Building2, Megaphone, BarChart3,
  Search, CheckCircle2, Star, Sparkles, Mail, MessageCircle, Zap, Users, Globe, Check,
  ChevronDown, ChevronUp, Play, Lock, Clock, Heart, Award, ArrowUpRight, HelpCircle, LayoutDashboard,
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
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased selection:bg-blue-500 selection:text-white">
      {/* ================= HEADER NAVBAR ================= */}
      <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3.5 no-underline group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-105 transition">
              <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-xl font-black text-white tracking-tight leading-none">
                VieChat
              </div>
              <div className="text-[10px] font-bold text-blue-400 tracking-widest uppercase mt-1">
                PLATFORM BÁN HÀNG & AI ĐA KÊNH
              </div>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-300">
            <a href="#features" className="hover:text-blue-400 transition no-underline">
              Ứng dụng
            </a>
            <a href="#ai-solution" className="hover:text-blue-400 transition no-underline">
              Giải pháp AI
            </a>
            <a href="#antiban" className="hover:text-blue-400 transition no-underline">
              Anti-ban
            </a>
            <a href="#pricing" className="hover:text-blue-400 transition no-underline">
              Bảng giá
            </a>
            <a href="#faq" className="hover:text-blue-400 transition no-underline">
              Hỏi đáp FAQ
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-xs font-extrabold transition no-underline shadow-lg shadow-blue-500/25 flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Vào trang quản trị</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-xs font-bold text-slate-300 hover:text-white transition no-underline"
                >
                  Đăng nhập
                </Link>

                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-xs font-extrabold transition no-underline shadow-lg shadow-blue-500/25 flex items-center gap-1.5 cursor-pointer"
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
      <section className="relative pt-20 pb-28 md:pt-28 md:pb-36 overflow-hidden bg-gradient-to-b from-slate-900 via-blue-950/40 to-slate-900">
        {/* Background Glowing Ambient Orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-300 text-xs font-bold shadow-2xs backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>Nền tảng Tự động hóa Bán hàng & Trợ lý AI Đa kênh Thế hệ mới</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-tight">
            Quản lý tin nhắn tập trung &{' '}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              bứt phá doanh số với AI
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-300 font-medium leading-relaxed max-w-3xl mx-auto">
            VieChat tự động hóa 100% quy trình tư vấn Zalo, Facebook Fanpage & Instagram DM. Tự động trả lời comment, chốt đơn tức thì và tích hợp bộ công cụ Anti-ban bảo vệ tài khoản cá nhân.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href={isLoggedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-extrabold text-sm transition no-underline shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer"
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
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white/5 border border-white/15 hover:bg-white/10 text-white font-bold text-sm transition no-underline shadow-2xs flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 text-blue-400 fill-blue-400" />
              <span>Xem demo tính năng AI</span>
            </a>
          </div>

          <p className="text-xs text-slate-400 font-semibold pt-1">
            ✓ Không cần nạp thẻ • ✓ Cài đặt trong 3 phút • ✓ Hỗ trợ 24/7
          </p>
        </div>
      </section>

      {/* ================= METRICS & TRUST BAR ================= */}
      <section className="py-12 bg-slate-950 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-blue-400">500+</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Doanh nghiệp tin dùng</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-emerald-400">1.2M+</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tin nhắn đã tự động hóa</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-purple-400">99.9%</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chính xác AI Persona</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-amber-400">24/7</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thời gian phản hồi tức thì</div>
          </div>
        </div>
      </section>

      {/* ================= MODULES GRID SECTION ================= */}
      <section id="features" className="py-24 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Mỗi nhu cầu, một ứng dụng chuyên biệt
            </h2>
            <p className="text-sm text-slate-400 font-medium max-w-xl mx-auto">
              Hệ sinh thái công cụ quản lý bán hàng đa kênh toàn diện cho doanh nghiệp Việt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-blue-500/50 transition">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Hộp thư Đa kênh (Zalo, FB, IG)</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Gom toàn bộ hội thoại từ Zalo cá nhân, Zalo OA, Fanpage Facebook và Instagram DM vào 1 màn hình duy nhất. Phân quyền nhân viên, gán nhãn KH thông minh.
              </p>
            </div>

            <div id="ai-solution" className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-purple-500/50 transition scroll-mt-24">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-bold">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Trợ lý AI Tư vấn 24/7</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Tự động tư vấn sản phẩm, báo giá, trả lời thắc mắc của khách hàng theo kịch bản Persona chuyên nghiệp với công nghệ Gemini, ChatGPT & Claude.
              </p>
            </div>

            <div id="antiban" className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-amber-500/50 transition scroll-mt-24">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Hệ thống Anti-ban Thông minh</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Thuật toán bảo vệ Zalo cá nhân vượt trội: kiểm soát giờ làm việc, giới hạn tin/ngày, chống gửi dồn burst guard và trùng lặp nội dung.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-emerald-500/50 transition">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Hệ thống Đơn hàng Đích & CRM</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Đẩy đơn trực tiếp từ chat sang website/CRM của bạn hoặc tự động lưu vào Google Sheet. Đồng bộ giá và thông tin sản phẩm tức thì.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-rose-500/50 transition">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-bold">
                <Megaphone className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Gửi Hàng loạt & Chúc Sinh nhật</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Tự động gửi lời chúc mừng sinh nhật, khuyến mại định kỳ và follow-up khách hàng im lặng theo đúng luật chống spam 24h.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-slate-800/60 border border-slate-700/80 space-y-4 hover:border-teal-500/50 transition">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Báo cáo & Quản lý Nhân sự</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Theo dõi thời gian phản hồi tin nhắn của từng sale, tỷ lệ chốt đơn, doanh số theo kênh và đánh giá hiệu suất trực quan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PRICING SECTION ================= */}
      <section id="pricing" className="py-24 bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Bảng giá linh hoạt cho mọi nhu cầu
            </h2>
            <p className="text-sm text-slate-400 font-medium max-w-xl mx-auto">
              Không chi phí ẩn. Nâng cấp hoặc hủy gói bất kỳ lúc nào.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Starter */}
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">Dùng thử</h3>
                <div className="text-3xl font-black text-white">0đ <span className="text-xs font-normal text-slate-400">/ 30 ngày</span></div>
                <p className="text-xs text-slate-400">Dành cho cá nhân trải nghiệm tính năng cơ bản.</p>
                <ul className="space-y-2.5 text-xs text-slate-300 pt-4 border-t border-slate-800">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Quản lý 1 tài khoản Zalo</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Trợ lý AI thử nghiệm</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Anti-ban tiêu chuẩn</li>
                </ul>
              </div>
              <Link href={isLoggedIn ? "/dashboard" : "/register"} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs text-center transition no-underline block">
                {isLoggedIn ? 'Vào trang quản trị' : 'Đăng ký Dùng thử'}
              </Link>
            </div>

            {/* Pro (Highlighted) */}
            <div className="p-8 rounded-3xl bg-gradient-to-b from-blue-900/60 to-slate-900 border-2 border-blue-500 space-y-6 flex flex-col justify-between shadow-2xl relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-blue-500 text-white text-[10px] font-black uppercase tracking-wider">
                GÓI KHUYÊN DÙNG
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">Pro</h3>
                <div className="text-3xl font-black text-white">2.600.000đ <span className="text-xs font-normal text-slate-400">/ tháng</span></div>
                <p className="text-xs text-slate-300">Giải pháp toàn diện cho Shop & Doanh nghiệp vừa.</p>
                <ul className="space-y-2.5 text-xs text-slate-200 pt-4 border-t border-blue-500/30">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" /> Quản lý 20 tài khoản Zalo & Facebook</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" /> Trợ lý AI nâng cao (Claude / GPT-4o / Gemini)</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" /> Full bộ quy tắc Anti-ban cao cấp</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" /> Đẩy đơn Google Sheet & CRM Webhook</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" /> Tự động chúc sinh nhật & Gửi hàng loạt</li>
                </ul>
              </div>
              <Link href={isLoggedIn ? "/dashboard" : "/register"} className="w-full py-3.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-extrabold text-xs text-center transition no-underline block shadow-lg shadow-blue-500/25">
                {isLoggedIn ? 'Vào trang quản trị ngay' : 'Nâng cấp Gói Pro ngay'}
              </Link>
            </div>

            {/* Enterprise */}
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">Enterprise</h3>
                <div className="text-3xl font-black text-white">Liên hệ</div>
                <p className="text-xs text-slate-400">Thiết kế riêng cho Tập đoàn & Doanh nghiệp lớn.</p>
                <ul className="space-y-2.5 text-xs text-slate-300 pt-4 border-t border-slate-800">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Không giới hạn tài khoản kênh</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Tùy biến AI Model & Database riêng</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Hỗ trợ kỹ thuật 24/7 ưu tiên</li>
                </ul>
              </div>
              <button onClick={() => alert('Liên hệ hotline tư vấn Enterprise')} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer">
                Liên hệ Tư vấn
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ SECTION ================= */}
      <section id="faq" className="py-24 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Câu hỏi thường gặp (FAQ)
            </h2>
            <p className="text-sm text-slate-400 font-medium">
              Giải đáp thắc mắc phổ biến của khách hàng khi sử dụng VieChat.
            </p>
          </div>

          <div className="space-y-4">
            {faqList.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden transition"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left font-bold text-sm text-white flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp className="w-5 h-5 text-blue-400 shrink-0" /> : <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-slate-300 font-medium leading-relaxed border-t border-slate-700/50 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="bg-slate-950 text-white py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500 text-white flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-white text-sm">VieChat — Platform Doanh Nghiệp</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-white transition no-underline">
              Đăng nhập
            </Link>
            <Link href="/register" className="hover:text-white transition no-underline">
              Đăng ký dùng thử
            </Link>
            <span>© 2026 VieChat SaaS Platform. All rights reserved.</span>
          </div>
        </div>
      </footer>

      {/* Floating Contact Bubbles */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        <button
          onClick={() => alert('Mở chat hỗ trợ Messenger')}
          className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg hover:scale-110 transition cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
        <button
          onClick={() => alert('Mở chat hỗ trợ Zalo')}
          className="w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition cursor-pointer font-bold text-xs"
        >
          Zalo
        </button>
        <button
          onClick={() => alert('Gửi Email cho bộ phận hỗ trợ')}
          className="w-12 h-12 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition cursor-pointer"
        >
          <Mail className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  ArrowUp,
} from 'lucide-react';
import PlatformLogo from '@/components/common/PlatformLogo';

interface LandingFooterProps {
  isLandingPage?: boolean;
}

export default function LandingFooter({ isLandingPage }: LandingFooterProps) {
  const pathname = usePathname();
  const isHome = isLandingPage !== undefined ? isLandingPage : pathname === '/';

  const getHref = (hash: string) => (isHome ? hash : `/${hash}`);

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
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
              <li>
                <Link href={getHref('#playground')} className="hover:text-white transition-colors">
                  Hộp thư đa kênh Omnichannel
                </Link>
              </li>
              <li>
                <Link href={getHref('#features')} className="hover:text-white transition-colors">
                  Trợ lý AI Persona &amp; Sandbox
                </Link>
              </li>
              <li>
                <Link href={getHref('#features')} className="hover:text-white transition-colors">
                  Bộ giáp Anti-ban Zalo
                </Link>
              </li>
              <li>
                <Link href={getHref('#features')} className="hover:text-white transition-colors">
                  Gửi tin nhắn hàng loạt Broadcast
                </Link>
              </li>
              <li>
                <Link href={getHref('#features')} className="hover:text-white transition-colors">
                  Đặt lịch &amp; Nhắc việc tự động
                </Link>
              </li>
              <li>
                <Link href={getHref('#roi')} className="hover:text-white transition-colors">
                  Báo cáo &amp; Phân tích ROI
                </Link>
              </li>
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
              Tài Nguyên &amp; Blog
            </h4>
            <ul className="space-y-2.5 text-[13px] text-slate-400 list-none p-0 m-0">
              <li><Link href="/blog" className="hover:text-white transition-colors flex items-center gap-1.5 font-semibold text-slate-200"><span>Blog &amp; Cẩm nang</span> <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-primary/30 text-primary-300 font-normal">Mới</span></Link></li>
              <li><Link href="/dashboard/guides" className="hover:text-white transition-colors">Hướng dẫn sử dụng (Docs)</Link></li>
              <li><Link href={getHref('#playground')} className="hover:text-white transition-colors">Trải nghiệm Live Cockpit</Link></li>
              <li><Link href={getHref('#roi')} className="hover:text-white transition-colors">Công cụ tính toán ROI</Link></li>
              <li><Link href={getHref('#pricing')} className="hover:text-white transition-colors">Bảng giá &amp; Gói cước</Link></li>
              <li><Link href="/policy" className="hover:text-white transition-colors">Chính sách bảo mật dữ liệu</Link></li>
              <li><Link href={getHref('#faq')} className="hover:text-white transition-colors">Câu hỏi thường gặp (FAQ)</Link></li>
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
            <Link href="/blog" className="hover:text-slate-300 transition-colors">
              Blog
            </Link>
            <span>·</span>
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
              <ArrowUp className="w-3.5 h-3.5" /> Đầu trang
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

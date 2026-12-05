'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ArrowRight,
  Sparkles,
  Bot,
  Zap,
  MessageSquare,
  TrendingUp,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { AuthService } from '@/services/auth.service';
import { useAuthStatus } from '@/hooks/useAuthStatus';
import MagneticWrapper from '@/components/animations/MagneticWrapper';

interface LandingHeaderProps {
  isLandingPage?: boolean;
}

export default function LandingHeader({ isLandingPage }: LandingHeaderProps) {
  const pathname = usePathname();
  const isHome = isLandingPage !== undefined ? isLandingPage : pathname === '/';

  const isLoggedIn = useAuthStatus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featuresDropdownOpen, setFeaturesDropdownOpen] = useState(false);

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const hamburgerBtnRef = useRef<HTMLButtonElement>(null);

  // Close mobile menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target) &&
        hamburgerBtnRef.current &&
        !hamburgerBtnRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  // Helper for anchor link routing
  const getHref = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <>
      <div className="fixed top-[calc(var(--banner-top-offset,0px)+16px)] inset-x-0 z-40 flex justify-center px-4 pointer-events-none transition-[top] duration-200">
        <header className="pointer-events-auto max-w-[1020px] w-full bg-background/90 dark:bg-slate-900/90 backdrop-blur-xl border border-border rounded-full shadow-lg shadow-primary/5 px-4 sm:px-6 h-14 flex items-center justify-between transition-all">
          {/* Brand Logo */}
          <Link
            href="/"
            onClick={(e) => {
              // Đang ở trang chủ: bấm logo phải cuộn về đầu trang (Next không tự làm vậy)
              if (pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (window.location.hash) window.history.replaceState(null, '', '/');
              }
            }}
            className="flex items-center gap-2 sm:gap-2.5 no-underline group shrink-0"
          >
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
          </Link>

          {/* Navigation Links: Visible down to 750px (>= 751px) */}
          <nav className="hidden min-[751px]:flex items-center gap-5 lg:gap-7 text-[13px] font-semibold text-muted-foreground">
            {/* Dropdown: Tính năng & AI */}
            <div
              className="relative"
              onMouseEnter={() => setFeaturesDropdownOpen(true)}
              onMouseLeave={() => setFeaturesDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setFeaturesDropdownOpen(!featuresDropdownOpen)}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${featuresDropdownOpen
                  ? 'text-primary bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>Tính năng &amp; AI</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${featuresDropdownOpen ? 'rotate-180 text-primary' : 'text-muted-foreground'
                    }`}
                />
              </button>

              {/* Mega-menu Popup Panel */}
              {featuresDropdownOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50 w-[340px] animate-in fade-in zoom-in-95 duration-150">
                  <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2 shadow-2xl space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFeaturesDropdownOpen(false);
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(
                            new CustomEvent('open-demo-booking', {
                              detail: { source: 'header_dropdown_demo' },
                            }),
                          );
                        }
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline text-left cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-primary transition-colors flex items-center gap-1.5">
                          <span>Trải nghiệm Live Demo</span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-primary/15 text-primary">Form 1-1</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          Đăng ký nhận tư vấn và trải nghiệm tài khoản demo trực tiếp
                        </div>
                      </div>
                    </button>

                    <Link
                      href={getHref('#features')}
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
                    </Link>

                    <Link
                      href={getHref('#deepdive')}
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
                    </Link>

                    <Link
                      href={getHref('#roi')}
                      onClick={() => setFeaturesDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition group no-underline"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          Tính toán ROI &amp; Tiết kiệm
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          Đo lường chi phí nhân sự &amp; doanh thu
                        </div>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link href={getHref('#pricing')} className="hover:text-foreground transition-colors no-underline">
              Bảng giá
            </Link>
            <Link href={getHref('#faq')} className="hover:text-foreground transition-colors no-underline">
              FAQ
            </Link>
            <Link
              href="/blog"
              className={`transition-colors no-underline flex items-center gap-1.5 ${pathname.startsWith('/blog') ? 'text-primary font-bold' : 'hover:text-foreground'
                }`}
            >
              <span>Blog</span>
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                Mới
              </span>
            </Link>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {/* Desktop Auth Buttons (Hidden on Mobile/Tablet <= 940px, placed inside 3-bar hamburger drawer) */}
            {/* Cả hai biến thể luôn được render; CSS (html[data-auth]) chọn cái đúng trước khi vẽ → không chớp */}
            <>
              <div className="when-auth hidden min-[941px]:block">
                <MagneticWrapper strength={0.3}>
                  <Button asChild size="sm" className="inline-flex rounded-full bg-primary hover:bg-primary/90 text-white text-[12.5px] font-bold px-4 h-9 shadow-xs cursor-pointer">
                    <Link href="/dashboard" className="flex items-center gap-1.5">
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </Link>
                  </Button>
                </MagneticWrapper>
              </div>
              <div className="when-guest hidden min-[941px]:flex items-center gap-1.5">
                <Button asChild variant="ghost" size="sm" className="rounded-full text-foreground/80 hover:text-foreground text-[12.5px] font-semibold px-3 h-9 cursor-pointer">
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
            </>

            {/* Mobile/Tablet Hamburger Button (Visible <= 940px) */}
            <button
              ref={hamburgerBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="min-[941px]:hidden w-9 h-9 rounded-full border border-border bg-card/80 flex items-center justify-center text-foreground hover:bg-muted transition cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>
      </div>

      {/* Mobile/Tablet Navigation Dropdown / Drawer (Visible <= 940px) */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop overlay: tapping anywhere outside immediately closes drawer */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 min-[941px]:hidden bg-slate-950/40 backdrop-blur-[2px] animate-in fade-in duration-200"
            aria-hidden="true"
          />

          <div
            ref={mobileMenuRef}
            className="fixed inset-x-4 top-[calc(var(--banner-top-offset,0px)+76px)] z-50 min-[941px]:hidden bg-card/95 backdrop-blur-2xl border border-border rounded-3xl p-5 shadow-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-200"
          >
          <nav className="flex flex-col gap-2.5 text-sm font-semibold text-foreground">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('open-demo-booking', {
                      detail: { source: 'header_mobile_menu_demo' },
                    }),
                  );
                }
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-muted/80 transition cursor-pointer flex items-center justify-between"
            >
              <span>Trải nghiệm Live Demo</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">Đăng ký</span>
            </button>
            <Link
              href={getHref('#features')}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Tính năng nổi bật
            </Link>
            <Link
              href={getHref('#deepdive')}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Công nghệ Trợ lý AI
            </Link>
            <Link
              href={getHref('#roi')}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Tính toán ROI &amp; Tiết kiệm
            </Link>
            <Link
              href={getHref('#pricing')}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Bảng giá dịch vụ
            </Link>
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
            <Link
              href={getHref('#faq')}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-muted/80 transition"
            >
              Câu hỏi thường gặp (FAQ)
            </Link>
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
      </>
    )}
  </>
);
}

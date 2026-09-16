'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { X, Sparkles, ArrowRight, Ticket, Copy, Check, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { BannerService, ClientBanner, BannerSlideItem } from '@/services/banner.service';

export default function TopHeaderBanner() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<ClientBanner | null>(null);
  const [closed, setClosed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const bannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    async function loadBanner() {
      try {
        const banners = await BannerService.getActiveBanners('top_header', pathname);
        if (banners.length > 0) {
          const active = banners[0];
          if (!BannerService.isBannerDismissed(active)) {
            setBanner(active);
            setClosed(false);
            setSlideIdx(0);
            BannerService.recordImpression(active.id);

            if (active.autoCloseSeconds && active.autoCloseSeconds > 0) {
              const timer = setTimeout(() => {
                setClosed(true);
                BannerService.dismissBanner(active);
              }, active.autoCloseSeconds * 1000);
              return () => clearTimeout(timer);
            }
          } else {
            setBanner(null);
          }
        } else {
          setBanner(null);
        }
      } catch {
        setBanner(null);
      }
    }
    loadBanner();
  }, [pathname]);

  // Dynamically measure exact banner offset height and sync --banner-top-offset
  useEffect(() => {
    if (!banner || closed) {
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--banner-top-offset', '0px');
      }
      return;
    }

    const el = bannerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = el.offsetHeight;
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--banner-top-offset', `${h}px`);
      }
    };

    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [banner, closed]);

  // Image Slider Auto-rotation Timer for Top Header
  useEffect(() => {
    if (!banner || banner.type !== 'image_slider' || !banner.sliderImages || banner.sliderImages.length <= 1) {
      return;
    }
    const intervalSec = Math.max(banner.sliderInterval || 4, 2);
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % (banner.sliderImages?.length || 1));
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [banner]);

  if (!banner || closed) return null;

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setClosed(true);
    BannerService.dismissBanner(banner);
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--banner-top-offset', '0px');
    }
  };

  const handleNavigate = (targetUrl?: string) => {
    const url = targetUrl || banner?.ctaLink || banner?.linkUrl;
    if (!url || url.trim() === '') return;
    if (banner?.id) {
      BannerService.recordClick(banner.id);
    }
    if (
      url === '#demo' ||
      url === '#demo-booking' ||
      url === '#book-demo' ||
      url.toLowerCase().includes('demo-booking') ||
      url.toLowerCase().includes('/demo')
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('open-demo-booking', {
            detail: { bannerId: banner?.id, bannerTitle: banner?.title, source: 'landing_banner_top' },
          }),
        );
      }
      return;
    }
    if (url.startsWith('http')) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = url;
    }
  };

  const handleCopyCode = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const voucherCode = banner.marqueeText || 'VICHAT500K';

  return (
    <aside
      ref={bannerRef}
      role="banner"
      aria-label="Thông báo banner"
      style={{
        backgroundColor: banner.backgroundColor || '#0F172A',
        color: banner.textColor || '#FFFFFF',
      }}
      className="sticky top-0 z-50 w-full min-h-[42px] py-2 px-4 flex items-center justify-between shadow-xs select-none transition-all overflow-hidden group"
    >
      {/* ── 1. IMAGE CAROUSEL / SLIDER FORMAT ── */}
      {banner.type === 'image_slider' ? (
        (() => {
          let slides: BannerSlideItem[] = [];
          const rawSlides = banner.sliderImages;
          if (Array.isArray(rawSlides)) {
            slides = rawSlides;
          } else if (typeof rawSlides === 'string') {
            try {
              slides = JSON.parse(rawSlides);
            } catch {
              slides = [];
            }
          }
          if (slides.length === 0 && banner.imageUrl) {
            slides = [
              {
                imageUrl: banner.imageUrl,
                title: banner.title,
                description: banner.description,
                linkUrl: banner.linkUrl || banner.ctaLink,
                ctaText: banner.ctaText,
              },
            ];
          }

          if (slides.length === 0) {
            return null;
          }

          const currentSlide = slides[slideIdx] || slides[0];

          return (
            <div
              onClick={() => handleNavigate(currentSlide.linkUrl)}
              className="w-full max-w-7xl mx-auto flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-purple-600 text-white flex items-center gap-1 shadow-xs">
                  <Layers className="w-2.5 h-2.5" /> {slideIdx + 1}/{slides.length}
                </span>

                {currentSlide.imageUrl && (
                  <img
                    src={currentSlide.imageUrl}
                    alt="slide-thumb"
                    className="h-6 w-12 object-cover rounded shadow-xs shrink-0"
                  />
                )}

                <span className="text-xs font-bold truncate">
                  {currentSlide.title || banner.title}
                </span>

                {currentSlide.description && (
                  <span className="text-xs opacity-80 truncate hidden md:inline">
                    · {currentSlide.description}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {slides.length > 1 && (
                  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((prev) => (prev === 0 ? slides.length - 1 : prev - 1))}
                      className="p-1 rounded hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
                      title="Slide trước"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                      className="p-1 rounded hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
                      title="Slide kế tiếp"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {(currentSlide.ctaText || banner.ctaText) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNavigate(currentSlide.linkUrl);
                    }}
                    className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-sm transition-transform group-hover:scale-105 flex items-center gap-1 cursor-pointer"
                  >
                    <span>{currentSlide.ctaText || banner.ctaText}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })()
      ) : banner.type === 'running_text' ? (
        /* ── 2. RUNNING TEXT FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="w-full flex items-center justify-between gap-3 max-w-7xl mx-auto overflow-hidden cursor-pointer"
        >
          <div className="shrink-0 z-10 flex items-center">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs animate-pulse">
              <Sparkles className="w-3 h-3" /> HOT
            </span>
          </div>

          <div className="flex-1 overflow-hidden relative min-w-0">
            <span
              className="text-xs font-semibold animate-marquee inline-block whitespace-nowrap pl-4 tracking-wide"
              style={{ animationDuration: `${banner.marqueeSpeed || 22}s` }}
            >
              {banner.marqueeText || banner.title}
            </span>
          </div>

          {banner.ctaText && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-sm transition-transform group-hover:scale-105 flex items-center gap-1 cursor-pointer"
              >
                <span>{banner.ctaText}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      ) : banner.type === 'rich_content' ? (
        /* ── 3. THẺ KHUYẾN MÃI / VOUCHER RIBBON FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="w-full max-w-7xl mx-auto flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-rose-500 text-white flex items-center gap-1 shadow-xs">
              <Ticket className="w-3 h-3" /> VOUCHER
            </span>
            <span className="text-xs font-bold truncate">
              {banner.title}
            </span>
            {voucherCode && (
              <span
                onClick={(e) => handleCopyCode(e, voucherCode)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border border-dashed border-white/60 bg-white/10 hover:bg-white/20 text-xs font-mono font-bold transition cursor-pointer"
                title="Bấm để sao chép mã"
              >
                <span>MÃ: {voucherCode}</span>
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 opacity-70" />}
              </span>
            )}
          </div>

          {banner.ctaText && (
            <button
              type="button"
              className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-sm transition-transform group-hover:scale-105 shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <span>{banner.ctaText}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : banner.imageUrl ? (
        /* ── 4. SINGLE IMAGE / GIF BANNER FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={banner.imageUrl}
              alt={banner.title}
              className="h-7 max-w-[200px] sm:max-w-[320px] object-contain rounded shrink-0"
            />
            <span className="text-xs font-semibold truncate hidden md:inline">
              {banner.title}
            </span>
          </div>

          {banner.ctaText && (
            <button
              type="button"
              className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-sm transition-transform shrink-0 cursor-pointer"
            >
              {banner.ctaText} →
            </button>
          )}
        </div>
      ) : (
        /* ── 5. DEFAULT TEXT BANNER ── */
        <div
          onClick={() => handleNavigate()}
          className="w-full max-w-7xl mx-auto flex items-center justify-between text-xs font-medium cursor-pointer"
        >
          <span>{banner.title}</span>
          {banner.ctaText && <span className="font-bold underline">{banner.ctaText}</span>}
        </div>
      )}

      {/* Close Button */}
      {banner.closeable !== false && (
        <button
          type="button"
          onClick={handleClose}
          aria-label="Đóng banner"
          className="ml-3 p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition shrink-0 cursor-pointer"
          title="Đóng banner"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </aside>
  );
}

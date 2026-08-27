'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  X,
  Sparkles,
  ArrowRight,
  Zap,
  Ticket,
  Copy,
  Check,
  Tag,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { BannerService, ClientBanner, BannerSlideItem } from '@/services/banner.service';

export default function DashboardInlineBanner() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<ClientBanner | null>(null);
  const [closed, setClosed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    async function loadBanner() {
      try {
        const banners = await BannerService.getActiveBanners('dashboard_inline', pathname);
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

  // Image Slider Auto-rotation Timer
  useEffect(() => {
    if (!banner || banner.type !== 'image_slider' || !banner.sliderImages || banner.sliderImages.length <= 1 || isPaused) {
      return;
    }
    const intervalSec = Math.max(banner.sliderInterval || 4, 2);
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % (banner.sliderImages?.length || 1));
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [banner, isPaused]);

  if (!banner || closed) return null;

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setClosed(true);
    if (banner) {
      BannerService.dismissBanner(banner);
    }
  };

  const handleNavigate = (targetUrl?: string) => {
    const url = targetUrl || banner?.ctaLink || banner?.linkUrl;
    if (!url || url.trim() === '') return;
    if (banner?.id) {
      BannerService.recordClick(banner.id);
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
  const hasBannerLink = Boolean((banner.linkUrl && banner.linkUrl.trim() !== '') || (banner.ctaLink && banner.ctaLink.trim() !== ''));

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm border border-slate-200/80 dark:border-slate-800 transition-all duration-300 hover:shadow-md select-none group ${
        hasBannerLink ? 'cursor-pointer' : ''
      }`}
      onClick={() => hasBannerLink && handleNavigate()}
      style={{
        backgroundColor: banner.backgroundColor || '#0F172A',
        color: banner.textColor || '#FFFFFF',
      }}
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
              className="relative w-full h-44 sm:h-52 md:h-60 bg-slate-950 overflow-hidden cursor-pointer flex items-center justify-center"
            >
              {/* Slide Background Image */}
              {currentSlide.imageUrl ? (
                <img
                  src={currentSlide.imageUrl}
                  alt={currentSlide.title || banner.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400 text-xs">
                  Không có hình ảnh
                </div>
              )}

              {/* Rich Gradient Vignette for perfect text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10 flex flex-col justify-between p-4 sm:p-6 text-white pointer-events-none">
                {/* Top Row: Slide Counter Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-600/90 text-white backdrop-blur-md shadow-xs flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      <span>{slideIdx + 1} / {slides.length}</span>
                    </span>
                    {banner.title && banner.title !== currentSlide.title && (
                      <span className="text-xs font-semibold opacity-90 hidden sm:inline-block drop-shadow-sm">
                        {banner.title}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Slide Info & CTA */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-auto">
                  <div className="space-y-1 max-w-xl">
                    <h3 className="font-extrabold text-base sm:text-lg md:text-xl tracking-tight text-white drop-shadow-md line-clamp-1">
                      {currentSlide.title || banner.title}
                    </h3>
                    {(currentSlide.description || banner.description) && (
                      <p className="text-xs sm:text-sm text-slate-200 line-clamp-1 drop-shadow-sm opacity-95">
                        {currentSlide.description || banner.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
                    {/* Pagination Dots */}
                    {slides.length > 1 && (
                      <div
                        className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/40 backdrop-blur-md"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {slides.map((_, dotIdx) => (
                          <button
                            key={dotIdx}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSlideIdx(dotIdx);
                            }}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              dotIdx === slideIdx
                                ? 'w-5 bg-white shadow-xs'
                                : 'w-2 bg-white/40 hover:bg-white/80'
                            }`}
                            title={`Chuyển đến slide #${dotIdx + 1}`}
                          />
                        ))}
                      </div>
                    )}

                    {/* Per-slide CTA Button */}
                    {(currentSlide.ctaText || banner.ctaText) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigate(currentSlide.linkUrl);
                        }}
                        className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-transform group-hover:scale-105 flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <span>{currentSlide.ctaText || banner.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Prev / Next Floating Navigation Arrows */}
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlideIdx((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-black/40 hover:bg-black/70 text-white backdrop-blur-md shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 cursor-pointer z-10"
                    title="Slide trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlideIdx((prev) => (prev + 1) % slides.length);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-black/40 hover:bg-black/70 text-white backdrop-blur-md shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 cursor-pointer z-10"
                    title="Slide kế tiếp"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          );
        })()
      ) : banner.type === 'running_text' ? (
        /* ── 2. RUNNING TEXT FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="py-3 px-4 sm:px-5 flex items-center justify-between gap-4 overflow-hidden cursor-pointer"
        >
          <div className="shrink-0 z-10 flex items-center">
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs animate-pulse">
              <Zap className="w-3 h-3" /> THÔNG BÁO
            </span>
          </div>

          <div className="flex-1 overflow-hidden relative min-w-0">
            <span
              className="text-xs sm:text-sm font-semibold animate-marquee inline-block whitespace-nowrap pl-4"
              style={{ animationDuration: `${banner.marqueeSpeed || 25}s` }}
            >
              {banner.marqueeText || banner.title}
            </span>
          </div>

          {banner.ctaText && (
            <div className="shrink-0 z-10 flex items-center">
              <button
                type="button"
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-xs shrink-0 flex items-center gap-1.5 transition-transform group-hover:scale-105 cursor-pointer"
              >
                <span>{banner.ctaText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : banner.type === 'rich_content' ? (
        /* ── 3. THẺ KHUYẾN MÃI / VOUCHER TICKET FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 relative cursor-pointer"
        >
          {/* Left coupon info */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20 shadow-inner">
              <Ticket className="w-7 h-7 text-amber-300" />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-rose-500 text-white flex items-center gap-1 shadow-xs">
                  <Tag className="w-3 h-3" /> VOUCHER ĐỘC QUYỀN
                </span>
                <h4 className="font-extrabold text-base sm:text-lg truncate">{banner.title}</h4>
              </div>
              <p className="text-xs sm:text-sm opacity-90 line-clamp-1">
                {banner.description || 'Áp dụng ngay để nhận ưu đãi thanh toán trực tiếp.'}
              </p>
            </div>
          </div>

          {/* Right voucher code box & CTA button */}
          <div className="flex items-center gap-3 shrink-0 self-start md:self-auto flex-wrap">
            {voucherCode && (
              <div
                onClick={(e) => handleCopyCode(e, voucherCode)}
                className="px-3.5 py-2 rounded-xl border-2 border-dashed border-white/50 bg-white/10 hover:bg-white/20 transition flex items-center gap-2 cursor-pointer"
                title="Bấm để sao chép mã"
              >
                <span className="text-xs sm:text-sm font-mono font-bold">MÃ: {voucherCode}</span>
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 opacity-70" />}
              </div>
            )}

            {banner.ctaText && (
              <button
                type="button"
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-transform group-hover:scale-105 flex items-center gap-2 cursor-pointer"
              >
                <span>{banner.ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : banner.imageUrl ? (
        /* ── 4. SINGLE IMAGE / GIF BANNER FORMAT ── */
        <div
          onClick={() => handleNavigate()}
          className="relative w-full h-32 sm:h-36 md:h-44 overflow-hidden flex items-center justify-center bg-slate-950 group cursor-pointer"
        >
          <img
            src={banner.imageUrl}
            alt={banner.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 sm:p-5 text-white pointer-events-none">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 pointer-events-auto">
              <div className="space-y-0.5 max-w-lg">
                <h4 className="font-extrabold text-sm sm:text-base tracking-tight drop-shadow-md truncate">{banner.title}</h4>
                {banner.description && (
                  <p className="text-[11px] sm:text-xs opacity-90 line-clamp-1 drop-shadow-sm">{banner.description}</p>
                )}
              </div>
              {banner.ctaText && (
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-md transition-transform group-hover:scale-105 flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ── 5. DEFAULT TEXT BANNER ── */
        <div
          onClick={() => handleNavigate()}
          className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
        >
          <div className="space-y-1">
            <h4 className="font-extrabold text-base sm:text-lg">{banner.title}</h4>
            <p className="text-xs sm:text-sm opacity-90 line-clamp-2">{banner.description}</p>
          </div>
          {banner.ctaText && (
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-md shrink-0 cursor-pointer"
            >
              {banner.ctaText} →
            </button>
          )}
        </div>
      )}

      {/* Close button */}
      {banner.closeable !== false && (
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md shadow-md transition-transform hover:scale-110 cursor-pointer"
          title="Tắt banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

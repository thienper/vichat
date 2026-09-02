'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  X,
  Sparkles,
  ArrowRight,
  Gift,
  Ticket,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { BannerService, ClientBanner, BannerSlideItem } from '@/services/banner.service';

export default function PopupModalBanner() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<ClientBanner | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [dontShowToday, setDontShowToday] = useState(false);
  const [copied, setCopied] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    async function checkPopup() {
      try {
        const banners = await BannerService.getActiveBanners('popup_modal', pathname);
        if (banners.length > 0) {
          const active = banners[0];
          if (!BannerService.isBannerDismissed(active)) {
            const timer = setTimeout(() => {
              setBanner(active);
              setIsOpen(true);
              setSlideIdx(0);
              BannerService.recordImpression(active.id);

              if (active.autoCloseSeconds && active.autoCloseSeconds > 0) {
                setTimeout(() => {
                  setIsOpen(false);
                  BannerService.dismissBanner(active);
                }, active.autoCloseSeconds * 1000);
              }
            }, 800);
            return () => clearTimeout(timer);
          } else {
            setBanner(null);
            setIsOpen(false);
          }
        } else {
          setBanner(null);
          setIsOpen(false);
        }
      } catch {
        setBanner(null);
        setIsOpen(false);
      }
    }
    checkPopup();
  }, [pathname]);

  // Image Slider Auto-rotation Timer for Popup Modal
  useEffect(() => {
    if (!banner || banner.type !== 'image_slider' || !banner.sliderImages || banner.sliderImages.length <= 1 || isPaused || !isOpen) {
      return;
    }
    const intervalSec = Math.max(banner.sliderInterval || 4, 2);
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % (banner.sliderImages?.length || 1));
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [banner, isPaused, isOpen]);

  if (!banner || !isOpen) return null;

  const handleClose = () => {
    setIsOpen(false);
    if (banner) {
      if (dontShowToday) {
        BannerService.setDontShowToday(banner.id);
      }
      BannerService.dismissBanner(banner);
    }
  };

  const handleNavigate = (targetUrl?: string) => {
    const url = targetUrl || banner.ctaLink || banner.linkUrl;
    if (!url || url.trim() === '') return;
    if (banner.id) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-banner-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[3px] animate-in fade-in duration-200"
    >
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border-0 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        style={{
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.4)',
        }}
      >
        {/* Close Button X on Top Right */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Đóng popup"
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md shadow-md transition-transform hover:scale-110 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ── 1. IMAGE CAROUSEL / SLIDER POPUP FORMAT ── */}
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
              <div>
                <div
                  onClick={() => handleNavigate(currentSlide.linkUrl)}
                  className="relative w-full h-56 sm:h-64 bg-slate-950 overflow-hidden cursor-pointer group"
                >
                  {currentSlide.imageUrl ? (
                    <img
                      src={currentSlide.imageUrl}
                      alt={currentSlide.title || banner.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                      Không có hình ảnh slide
                    </div>
                  )}

                  {/* Slide Counter Badge */}
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold backdrop-blur-md flex items-center gap-1 shadow-xs pointer-events-none">
                    <Layers className="w-3 h-3" />
                    <span>{slideIdx + 1} / {slides.length}</span>
                  </div>

                  {/* Prev / Next Arrows */}
                  {slides.length > 1 && (
                    <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlideIdx((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
                        }}
                        className="p-1.5 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-xs transition cursor-pointer"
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
                        className="p-1.5 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-xs transition cursor-pointer"
                        title="Slide kế tiếp"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Pagination Dots */}
                  {slides.length > 1 && (
                    <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10 pointer-events-auto">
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
                              : 'w-2 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Text Content below Carousel */}
                <div className="p-5 space-y-3 bg-white dark:bg-slate-900">
                  <h3 id="popup-banner-title" className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white line-clamp-1">
                    {currentSlide.title || banner.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {currentSlide.description || banner.description || 'Khám phá ngay ưu đãi và tính năng độc quyền dành riêng cho bạn.'}
                  </p>

                  {(currentSlide.ctaText || banner.ctaText) && (
                    <button
                      type="button"
                      onClick={() => handleNavigate(currentSlide.linkUrl)}
                      className="w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{currentSlide.ctaText || banner.ctaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        ) : banner.type === 'rich_content' ? (
          /* ── 2. THẺ KHUYẾN MÃI / VOUCHER MODAL FORMAT ── */
          <div className="overflow-hidden">
            {/* Top decorative header */}
            <div
              className="p-6 text-center text-white relative overflow-hidden"
              style={{ backgroundColor: banner.backgroundColor || '#6D28D9' }}
            >
              <div className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none" />
              <div className="inline-flex p-3 rounded-2xl bg-white/15 backdrop-blur-md mb-2 shadow-inner">
                <Gift className="w-7 h-7 text-amber-300" />
              </div>
              <span className="block text-[11px] font-black uppercase tracking-widest text-amber-300">
                ƯU ĐÃI ĐẶC QUYỀN
              </span>
              <h3 id="popup-banner-title" className="text-lg font-black tracking-tight mt-1">
                {banner.title}
              </h3>
            </div>

            {/* Content & Coupon Ticket Box */}
            <div className="p-6 space-y-4 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-600 dark:text-slate-300 text-center leading-relaxed">
                {banner.description || 'Sao chép mã ưu đãi bên dưới và áp dụng khi thanh toán để được giảm giá trực tiếp.'}
              </p>

              {/* Dotted coupon box */}
              {voucherCode && (
                <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border-2 border-dashed border-purple-400 dark:border-purple-800 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-1">
                      <Ticket className="w-3 h-3" /> MÃ VOUCHER
                    </span>
                    <strong className="text-sm font-mono font-black text-slate-900 dark:text-white tracking-wider">
                      {voucherCode}
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleCopyCode(e, voucherCode)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Đã chép!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {banner.ctaText && (
                <button
                  type="button"
                  onClick={() => handleNavigate()}
                  className="w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* ── 3. IMAGE / GIF OR RUNNING TEXT POPUP FORMAT ── */
          <div
            onClick={() => handleNavigate()}
            className="cursor-pointer overflow-hidden group"
          >
            {banner.imageUrl ? (
              <div className="w-full relative overflow-hidden bg-slate-950 flex items-center justify-center">
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="w-full max-h-[380px] object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            ) : (
              <div
                className="p-8 text-center text-white space-y-3"
                style={{ backgroundColor: banner.backgroundColor || '#6D28D9' }}
              >
                <div className="inline-flex p-3 rounded-2xl bg-white/10 backdrop-blur-md mb-1">
                  <Sparkles className="w-8 h-8 text-amber-300" />
                </div>
                <h3 id="popup-banner-title" className="text-xl font-black uppercase tracking-tight">
                  {banner.title}
                </h3>
                <p className="text-xs opacity-90 leading-relaxed">
                  {banner.description || banner.marqueeText}
                </p>
              </div>
            )}

            {banner.ctaText && (
              <div className="p-5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNavigate()}
                  className="w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Popup Footer with Don't show again */}
        <div className="px-5 pb-4 pt-1 bg-white dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <label className="flex items-center gap-2 cursor-pointer select-none text-[11.5px]">
            <input
              type="checkbox"
              checked={dontShowToday}
              onChange={(e) => setDontShowToday(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-purple-600 focus:ring-purple-500/20 accent-purple-600 cursor-pointer"
            />
            <span>Không hiển thị lại hôm nay</span>
          </label>

          <button
            type="button"
            onClick={handleClose}
            className="text-[11.5px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            Bỏ qua
          </button>
        </div>
      </div>
    </div>
  );
}

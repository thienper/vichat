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
import { useLenis } from '@/components/providers/SmoothScrollProvider';

/**
 * Preload a single image URL into browser cache.
 * Resolves safely on load, error, or after safety timeout.
 */
function preloadImage(url?: string, timeoutMs = 3500): Promise<void> {
  return new Promise((resolve) => {
    if (!url || typeof window === 'undefined' || typeof window.Image === 'undefined') {
      return resolve();
    }
    const img = new window.Image();
    let settled = false;

    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    const timer = setTimeout(done, timeoutMs);

    img.onload = () => {
      clearTimeout(timer);
      done();
    };
    img.onerror = () => {
      clearTimeout(timer);
      done();
    };

    img.src = url;
    if (img.complete) {
      clearTimeout(timer);
      done();
    }
  });
}

/**
 * Preload all banner images (main image + slider images) concurrently.
 */
async function preloadBannerImages(banner: ClientBanner, timeoutMs = 3500): Promise<void> {
  const urls: string[] = [];

  if (banner.imageUrl) {
    urls.push(banner.imageUrl);
  }

  if (banner.type === 'image_slider' && banner.sliderImages) {
    let slides: BannerSlideItem[] = [];
    if (Array.isArray(banner.sliderImages)) {
      slides = banner.sliderImages;
    } else if (typeof banner.sliderImages === 'string') {
      try {
        slides = JSON.parse(banner.sliderImages);
      } catch {
        slides = [];
      }
    }
    for (const slide of slides) {
      if (slide.imageUrl && !urls.includes(slide.imageUrl)) {
        urls.push(slide.imageUrl);
      }
    }
  }

  if (urls.length === 0) return;

  await Promise.all(urls.map((u) => preloadImage(u, timeoutMs)));
}

export default function PopupModalBanner() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<ClientBanner | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [dontShowToday, setDontShowToday] = useState(false);
  const [copied, setCopied] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const { lenis } = useLenis();

  // Stop Lenis and lock body scroll when popup is open
  useEffect(() => {
    if (!isOpen || !banner) return;
    lenis?.stop();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      lenis?.start();
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, banner, lenis]);

  useEffect(() => {
    let isCancelled = false;
    let autoCloseTimer: NodeJS.Timeout | null = null;
    let delayTimer: NodeJS.Timeout | null = null;

    async function checkPopup() {
      try {
        const banners = await BannerService.getActiveBanners('popup_modal', pathname);
        if (isCancelled) return;

        if (banners.length > 0) {
          const active = banners[0];
          if (!BannerService.isBannerDismissed(active)) {
            const delaySec = active.appearanceDelaySeconds !== undefined && active.appearanceDelaySeconds !== null
              ? active.appearanceDelaySeconds
              : 1;
            const delayMs = Math.max(delaySec * 1000, 200);

            // Chạy song song: vừa đếm ngược thời gian xuất hiện, vừa nạp ảnh ngầm trước vào browser cache
            const delayPromise = new Promise<void>((resolve) => {
              delayTimer = setTimeout(resolve, delayMs);
            });
            const preloadPromise = preloadBannerImages(active, 3500);

            // Đợi cả độ trễ và quá trình nạp ảnh hoàn tất -> Popup bật lên là ảnh đã sẵn sàng hiển thị ngay lập tức
            await Promise.all([delayPromise, preloadPromise]);

            if (isCancelled) return;

            setBanner(active);
            setIsOpen(true);
            setSlideIdx(0);
            BannerService.recordImpression(active.id);

            if (active.autoCloseSeconds && active.autoCloseSeconds > 0) {
              autoCloseTimer = setTimeout(() => {
                if (!isCancelled) {
                  setIsOpen(false);
                  BannerService.dismissBanner(active);
                }
              }, active.autoCloseSeconds * 1000);
            }
          } else {
            setBanner(null);
            setIsOpen(false);
          }
        } else {
          setBanner(null);
          setIsOpen(false);
        }
      } catch {
        if (!isCancelled) {
          setBanner(null);
          setIsOpen(false);
        }
      }
    }

    checkPopup();

    return () => {
      isCancelled = true;
      if (delayTimer) clearTimeout(delayTimer);
      if (autoCloseTimer) clearTimeout(autoCloseTimer);
    };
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
    const rawUrl = (targetUrl || banner.ctaLink || banner.linkUrl || '#demo').trim();
    if (banner.id) {
      BannerService.recordClick(banner.id);
    }
    if (
      !rawUrl ||
      rawUrl === '#' ||
      rawUrl === '#demo' ||
      rawUrl === '#demo-booking' ||
      rawUrl === '#playground' ||
      rawUrl.toLowerCase().includes('demo')
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('open-demo-booking', {
            detail: { bannerId: banner.id, bannerTitle: banner.title, source: 'landing_banner_popup' },
          }),
        );
      }
      setIsOpen(false);
      return;
    }
    if (rawUrl.startsWith('http')) {
      window.open(rawUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = rawUrl;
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

  const layout = banner.modalLayout || 'standard_card';
  const fit = banner.imageFit || 'contain';
  const size = banner.modalSize || 'standard';
  const isBottomSheet = layout === 'bottom_sheet' || banner.mobileLayout === 'bottom_sheet';

  // Responsive modal max-width class with generous desktop sizes for posters
  let maxWClass = 'max-w-[850px]';

  if (layout === 'image_only') {
    // Poster Độc Quyền (Chỉ Ảnh) hiển thị lớn, sắc nét, không bị teo nhỏ trên Desktop
    switch (size) {
      case 'compact':
        maxWClass = 'max-w-[620px]';
        break;
      case 'standard':
        maxWClass = 'max-w-[850px]';
        break;
      case 'large':
        maxWClass = 'max-w-[980px]';
        break;
      case 'wide':
        maxWClass = 'max-w-[1100px]';
        break;
      case 'cinema':
        maxWClass = 'max-w-[1240px]';
        break;
      default:
        maxWClass = 'max-w-[880px]';
    }
  } else if (layout === 'split_horizontal') {
    switch (size) {
      case 'compact':
        maxWClass = 'max-w-[740px]';
        break;
      case 'standard':
        maxWClass = 'max-w-[880px]';
        break;
      case 'large':
        maxWClass = 'max-w-[1020px]';
        break;
      case 'wide':
      case 'cinema':
        maxWClass = 'max-w-[1160px]';
        break;
      default:
        maxWClass = 'max-w-[920px]';
    }
  } else {
    // standard_card or bottom_sheet
    switch (size) {
      case 'compact':
        maxWClass = 'max-w-[460px]';
        break;
      case 'standard':
        maxWClass = 'max-w-[560px]';
        break;
      case 'large':
        maxWClass = 'max-w-[720px]';
        break;
      case 'wide':
      case 'cinema':
        maxWClass = 'max-w-[860px]';
        break;
      default:
        maxWClass = 'max-w-[560px]';
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-banner-title"
      data-lenis-prevent="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex justify-center bg-slate-950/50 backdrop-blur-[4px] animate-in fade-in duration-200 overscroll-contain ${
        isBottomSheet
          ? 'items-end sm:items-center p-0 sm:p-4'
          : 'items-center p-4'
      }`}
    >
      <div
        data-lenis-prevent="true"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className={`relative w-full ${maxWClass} bg-white dark:bg-slate-900 border-0 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 overscroll-contain ${
          isBottomSheet
            ? 'rounded-t-3xl rounded-b-none sm:rounded-3xl max-h-[90vh] overflow-y-auto'
            : 'rounded-3xl max-h-[92vh] overflow-y-auto'
        }`}
        style={{
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45)',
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

        {/* Drag handle for mobile bottom sheet */}
        {isBottomSheet && (
          <div className="sm:hidden w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto my-2" />
        )}

        {/* ── 1. LAYOUT: IMAGE ONLY (POSTER ĐỘC QUYỀN - 100% ẢNH KHÔNG CẮT) ── */}
        {layout === 'image_only' ? (
          <div
            onClick={() => handleNavigate()}
            className="relative group cursor-pointer overflow-hidden bg-slate-950/5"
          >
            {banner.imageUrl ? (
              <img
                src={banner.imageUrl}
                alt={banner.title}
                loading="eager"
                decoding="async"
                className={`w-full h-auto max-h-[85vh] ${
                  fit === 'cover' ? 'object-cover' : 'object-contain'
                } transition-transform duration-500 group-hover:scale-[1.005]`}
              />
            ) : (
              <div className="py-20 px-6 text-center text-slate-400 text-sm">
                Chưa có hình ảnh banner
              </div>
            )}

            {/* Floating CTA pill if CTA text exists */}
            {banner.ctaText && (
              <div className="absolute bottom-4 inset-x-0 flex justify-center px-4 pointer-events-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavigate();
                  }}
                  className="pointer-events-auto px-6 py-3 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-xl shadow-black/40 transition-all hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : layout === 'split_horizontal' ? (
          /* ── 2. LAYOUT: SPLIT HORIZONTAL (CHIA ĐÔI 2 CỘT NGANG WIDESCREEN) ── */
          <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
            {/* Left Column: Image */}
            <div
              onClick={() => handleNavigate()}
              className="relative w-full h-56 md:h-auto min-h-[220px] md:min-h-[360px] bg-slate-950 flex items-center justify-center overflow-hidden cursor-pointer group"
            >
              {banner.imageUrl ? (
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  loading="eager"
                  decoding="async"
                  className={`w-full h-full ${
                    fit === 'contain' ? 'object-contain' : 'object-cover'
                  } transition-transform duration-500 group-hover:scale-105`}
                />
              ) : (
                <div className="text-slate-500 text-xs">Không có hình ảnh</div>
              )}
            </div>

            {/* Right Column: Content & CTA */}
            <div className="p-6 md:p-8 flex flex-col justify-between bg-white dark:bg-slate-900 space-y-4">
              <div className="space-y-2.5">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 inline-block">
                  ƯU ĐÃI ĐẶC QUYỀN
                </span>
                <h3 id="popup-banner-title" className="text-lg md:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  {banner.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {banner.description || banner.marqueeText || 'Khám phá ngay ưu đãi và tính năng độc quyền dành riêng cho bạn.'}
                </p>

                {banner.type === 'rich_content' && voucherCode && (
                  <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border-2 border-dashed border-purple-400 dark:border-purple-800 flex items-center justify-between gap-2 mt-3">
                    <div>
                      <span className="text-[9px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-1">
                        <Ticket className="w-2.5 h-2.5" /> MÃ VOUCHER
                      </span>
                      <strong className="text-xs sm:text-sm font-mono font-black text-slate-900 dark:text-white">
                        {voucherCode}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyCode(e, voucherCode)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Đã chép' : 'Chép'}</span>
                    </button>
                  </div>
                )}
              </div>

              {banner.ctaText && (
                <button
                  type="button"
                  onClick={() => handleNavigate()}
                  className="w-full py-3.5 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : banner.type === 'image_slider' ? (
          /* ── 3. IMAGE CAROUSEL / SLIDER POPUP FORMAT ── */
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
                      loading="eager"
                      decoding="async"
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
          /* ── 4. THẺ KHUYẾN MÃI / VOUCHER MODAL FORMAT ── */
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
          /* ── 5. STANDARD CARD FORMAT WITH IMAGE ── */
          <div
            onClick={() => handleNavigate()}
            className="cursor-pointer overflow-hidden group"
          >
            {banner.imageUrl ? (
              <div className="w-full relative overflow-hidden bg-slate-950 flex items-center justify-center">
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  loading="eager"
                  decoding="async"
                  className={`w-full max-h-[380px] ${
                    fit === 'contain' ? 'object-contain' : 'object-cover'
                  } transition-transform duration-300 group-hover:scale-105`}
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

            <div className="p-5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 id="popup-banner-title" className="font-extrabold text-base text-slate-900 dark:text-white line-clamp-1">
                {banner.title}
              </h3>
              {banner.description && (
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {banner.description}
                </p>
              )}
              {banner.ctaText && (
                <button
                  type="button"
                  onClick={() => handleNavigate()}
                  className="w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  <span>{banner.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Popup Footer with Don't show again */}
        <div className="px-5 pb-4 pt-1 bg-white dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/60">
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

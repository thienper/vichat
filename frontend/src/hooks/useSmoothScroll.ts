'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register GSAP plugins safely on client side
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export interface SmoothScrollOptions {
  /**
   * Linear interpolation factor (0 < lerp <= 1).
   * @default 0.09
   */
  lerp?: number;

  /**
   * Thời lượng animation cuộn (giây).
   * @default 1.2
   */
  duration?: number;

  /**
   * Bật/tắt làm mượt cho con lăn chuột (mouse wheel).
   * @default true
   */
  smoothWheel?: boolean;

  /**
   * Hệ số nhân tốc độ cho con lăn chuột.
   * @default 1.0
   */
  wheelMultiplier?: number;

  /**
   * Hệ số nhân quán tính cảm ứng.
   * @default 1.5
   */
  touchMultiplier?: number;
}

/**
 * Custom Hook khởi tạo Lenis Smooth Scroll và đồng bộ hóa với GSAP Ticker & ScrollTrigger.
 * TỰ ĐỘNG VÔ HIỆU HÓA trên trang quản trị `/dashboard/*` để bảo toàn khả năng cuộn tự nhiên 100%,
 * tránh hoàn toàn hiện tượng 2 thanh cuộn hoặc kẹt cuộn trong CRM.
 */
export function useSmoothScroll(options: SmoothScrollOptions = {}) {
  const pathname = usePathname();
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const {
    lerp = 0.09,
    duration = 1.2,
    smoothWheel = true,
    wheelMultiplier = 1.0,
    touchMultiplier = 1.5,
  } = options;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. KIỂM TRA ROUTE: Vô hiệu hóa hoàn toàn Lenis trên các trang Dashboard / Admin
    const isDashboardRoute = pathname?.startsWith('/dashboard');

    if (isDashboardRoute) {
      // Hủy bỏ Lenis nếu đang chạy khi người dùng chuyển từ Landing sang Dashboard
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        setLenisInstance(null);
      }
      // Dọn sạch các class lenis trên thẻ <html>
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
      return;
    }

    // 2. Khởi tạo Lenis trên trang Marketing / Landing Page
    const lenis = new Lenis({
      lerp,
      duration,
      smoothWheel,
      wheelMultiplier,
      touchMultiplier,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    // 3. Đồng bộ hóa Lenis Scroll Event với GSAP ScrollTrigger
    const handleScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', handleScroll);

    // 4. Đồng bộ hóa với GSAP Ticker
    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    // 5. Tự động cuộn mượt khi tải trang có URL Hash (Cross-page Hash Navigation)
    let hashTimer: NodeJS.Timeout | null = null;
    if (window.location.hash) {
      hashTimer = setTimeout(() => {
        try {
          const target = document.querySelector(window.location.hash);
          if (target && lenisRef.current) {
            lenisRef.current.scrollTo(target as HTMLElement, {
              offset: -80,
              duration: 1.2,
            });
          }
        } catch (e) {}
      }, 150);
    }

    // 6. Bắt sự kiện click vào các Anchor Links để kích hoạt Lenis cuộn mượt + bù trừ Header
    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href) return;

      let hash = '';
      if (href.startsWith('#') && href.length > 1) {
        hash = href;
      } else if (href.startsWith('/#') && pathname === '/' && href.length > 2) {
        hash = href.replace('/', '');
      }

      if (hash) {
        try {
          const element = document.querySelector(hash);
          if (element && lenisRef.current) {
            e.preventDefault();
            lenisRef.current.scrollTo(element as HTMLElement, {
              offset: -80,
              duration: 1.2,
            });
            window.history.pushState(null, '', hash);
          }
        } catch (e) {}
      }
    };

    document.addEventListener('click', handleAnchorClick);

    // 7. Cleanup memory và giải phóng tài nguyên khi unmount hoặc đổi route
    return () => {
      if (hashTimer) clearTimeout(hashTimer);
      document.removeEventListener('click', handleAnchorClick);
      lenis.off('scroll', handleScroll);
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    };
  }, [pathname, lerp, duration, smoothWheel, wheelMultiplier, touchMultiplier]);

  return {
    lenis: lenisInstance,
    scrollTo: (target: string | HTMLElement | number, options?: Parameters<Lenis['scrollTo']>[1]) => {
      lenisRef.current?.scrollTo(target, options);
    },
    stop: () => lenisRef.current?.stop(),
    start: () => lenisRef.current?.start(),
  };
}

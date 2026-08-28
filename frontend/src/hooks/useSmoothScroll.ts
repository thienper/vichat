'use client';

import { useEffect, useRef, useState } from 'react';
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
   * Giá trị càng nhỏ thì độ trễ & quán tính (inertia) càng lớn, cuộn càng đầm.
   * Standard Awwwards / 13g.fr: 0.08 - 0.1
   * @default 0.09
   */
  lerp?: number;

  /**
   * Thời lượng animation cuộn (giây) khi dùng duration-based scrolling.
   * @default 1.2
   */
  duration?: number;

  /**
   * Bật/tắt làm mượt cho con lăn chuột (mouse wheel).
   * @default true
   */
  smoothWheel?: boolean;

  /**
   * Hệ số nhân tốc độ cho con lăn chuột (mouse wheel sensitivity).
   * @default 1.0
   */
  wheelMultiplier?: number;

  /**
   * Hệ số nhân quán tính cảm ứng cho màn hình cảm ứng (touch devices).
   * @default 1.5
   */
  touchMultiplier?: number;

  /**
   * Tự động chạy/dừng khi resize hoặc tab chuyển trạng thái ẩn.
   * @default true
   */
  autoRaf?: boolean;
}

/**
 * Custom Hook khởi tạo Lenis Smooth Scroll và đồng bộ hóa tuyệt đối với GSAP Ticker & ScrollTrigger.
 * Tuân thủ tiêu chuẩn tối ưu hóa phần cứng (GPU-accelerated, no lag, lagSmoothing(0)).
 */
export function useSmoothScroll(options: SmoothScrollOptions = {}) {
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
    // Chỉ khởi tạo trên trình duyệt
    if (typeof window === 'undefined') return;

    // 1. Khởi tạo Lenis instance với các tham số vật lý cao cấp
    const lenis = new Lenis({
      lerp, // Độ mượt nội suy: 0.09 cho cảm giác lướt lụa, không bị delay quá mức
      duration, // Thời lượng lướt chuẩn điện ảnh: 1.2s
      smoothWheel, // Làm mượt con lăn chuột
      wheelMultiplier, // Tỷ lệ cuộn chuẩn 1:1 theo hệ điều hành
      touchMultiplier, // Tối ưu gia tốc khi vuốt trên trackpad/màn cảm ứng
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Easing hàm số mũ Exponential Out
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    // 2. Đồng bộ hóa Lenis Scroll Event với GSAP ScrollTrigger
    // Giúp ScrollTrigger luôn tính toán chính xác vị trí trigger mà không bị lệch frame
    const handleScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', handleScroll);

    // 3. Tích hợp trực tiếp vòng lặp requestAnimationFrame của Lenis vào GSAP Ticker
    // GSAP Ticker cung cấp thời gian tính bằng giây (time), Lenis nhận mili-giây (time * 1000)
    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateTicker);

    // 4. QUAN TRỌNG: Tắt lagSmoothing trong GSAP Ticker
    // lagSmoothing mặc định của GSAP sẽ nhảy frame (jump) khi tải tài nguyên nặng,
    // gây giật khựng (stutter) với Lenis. Đặt lagSmoothing(0) đảm bảo chuyển động mượt liên tục.
    gsap.ticker.lagSmoothing(0);

    // 5. Cleanup memory nghiêm ngặt khi component unmount
    return () => {
      lenis.off('scroll', handleScroll);
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, [lerp, duration, smoothWheel, wheelMultiplier, touchMultiplier]);

  return {
    lenis: lenisInstance,
    scrollTo: (target: string | HTMLElement | number, options?: Parameters<Lenis['scrollTo']>[1]) => {
      lenisRef.current?.scrollTo(target, options);
    },
    stop: () => lenisRef.current?.stop(),
    start: () => lenisRef.current?.start(),
  };
}

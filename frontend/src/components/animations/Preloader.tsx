'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useLenis } from '@/components/providers/SmoothScrollProvider';

interface PreloaderProps {
  onComplete?: () => void;
  forceShow?: boolean;
}

/**
 * Preloader Seamless Aperture Split (Mở toả từ tâm liền mạch - Không còn đường kẻ giữa)
 * - Session-Aware: Chỉ chạy 1 lần duy nhất trong phiên truy cập (First-visit only).
 * - Tránh giật màn hình hoặc chặn cuộn khi người dùng chuyển qua lại giữa các trang con (Blog, Policy, Home).
 * - 2 cánh rèm trên & dưới gối nhẹ lên nhau 0.5% loại bỏ hoàn toàn đường viền nối giữa màn hình.
 * - Nền Pastel Lavender (#EBE6F8) phẳng mịn, sang trọng.
 * - Con số % to rõ nét cùng Logo chính giữa.
 * - Hiệu ứng kết thúc: 2 cánh màn tách đôi trượt vút lên trên và xuống dưới mở toang trang chủ.
 */
export default function Preloader({ onComplete, forceShow = false }: PreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const centerContentRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);

  const [isFinished, setIsFinished] = useState(false);
  const { stop, start } = useLenis();

  useEffect(() => {
    // 1. Kiểm tra session: Nếu đã xem trong phiên này và không forceShow thì bỏ qua ngay lập tức
    if (!forceShow) {
      try {
        const alreadySeen = sessionStorage.getItem('vichat_preloader_seen');
        if (alreadySeen === 'true') {
          setIsFinished(true);
          if (onComplete) {
            onComplete();
          }
          return;
        }
      } catch (e) {
        // Dự phòng nếu trình duyệt chặn truy cập sessionStorage
      }
    }

    // 2. Khóa cuộn trang khi đang tải
    stop();

    const countObj = { value: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setIsFinished(true);
          try {
            sessionStorage.setItem('vichat_preloader_seen', 'true');
          } catch (e) {}
          start();
          if (onComplete) {
            onComplete();
          }
        },
      });

      // 1. Logo & Con số xuất hiện
      tl.fromTo(
        logoRef.current,
        { scale: 0.75, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.7)' }
      );

      // 2. Đếm số % từ 0 -> 100
      tl.to(
        countObj,
        {
          value: 100,
          duration: 1.0,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (counterRef.current) {
              counterRef.current.textContent = `${Math.round(countObj.value)}%`;
            }
          },
        },
        '-=0.15'
      );

      // 3. Khi đạt 100%: Số & Logo mờ dần nhanh
      tl.to(centerContentRef.current, {
        scale: 0.88,
        opacity: 0,
        duration: 0.25,
        ease: 'power2.in',
      });

      // 4. HIỆU ỨNG MỞ TOẢ TỪ TÂM (Aperture Split Open)
      // Màn trên trượt vút lên, màn dưới trượt vút xuống đồng thời
      tl.to(
        topCurtainRef.current,
        {
          yPercent: -100,
          duration: 0.75,
          ease: 'power4.inOut',
        },
        '-=0.05'
      );

      tl.to(
        bottomCurtainRef.current,
        {
          yPercent: 100,
          duration: 0.75,
          ease: 'power4.inOut',
        },
        '<'
      );

      // 5. Ẩn hoàn toàn container
      tl.to(containerRef.current, {
        display: 'none',
        duration: 0,
      });
    }, containerRef);

    return () => {
      ctx.revert();
      start();
    };
  }, [stop, start, onComplete, forceShow]);

  if (isFinished) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] pointer-events-auto flex items-center justify-center select-none overflow-hidden"
    >
      {/* CÁNH MÀN TRÊN (Gối nhẹ 50.5% - Không có viền) */}
      <div
        ref={topCurtainRef}
        className="absolute top-0 inset-x-0 h-[50.5%] bg-[#EBE6F8] dark:bg-[#0B0F19] will-change-transform"
      />

      {/* CÁNH MÀN DƯỚI (Gối nhẹ 50.5% - Không có viền) */}
      <div
        ref={bottomCurtainRef}
        className="absolute bottom-0 inset-x-0 h-[50.5%] bg-[#EBE6F8] dark:bg-[#0B0F19] will-change-transform"
      />

      {/* KHỐI TRUNG TÂM: LOGO + % LOAD TO NỔI BẬT */}
      <div
        ref={centerContentRef}
        className="relative z-30 flex flex-col items-center justify-center gap-4 sm:gap-6 will-change-transform text-center"
      >
        {/* LOGO */}
        <div
          ref={logoRef}
          className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-xl animate-pulse" />
          <img
            src="/images/logo-vichat-Photoroom.png"
            alt="ViChat Logo"
            className="w-full h-full object-contain relative z-10 drop-shadow-sm"
          />
        </div>

        {/* % LOAD SIÊU TO NỔI BẬT */}
        <div className="flex items-center justify-center">
          <span
            ref={counterRef}
            className="font-mono text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter tabular-nums text-primary-950 dark:text-white drop-shadow-sm select-none"
          >
            0%
          </span>
        </div>
      </div>
    </div>
  );
}

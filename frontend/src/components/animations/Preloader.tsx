'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useLenis } from '@/components/providers/SmoothScrollProvider';

interface PreloaderProps {
  onComplete?: () => void;
}

/**
 * Preloader Awwwards-Standard (Phong cách 13g.fr)
 * - Đếm số phần trăm mượt mà 0% -> 100% bằng GSAP Timeline.
 * - Hiệu ứng trượt rèm curtain 2 lớp (layering reveal) bằng transform GPU.
 * - Khóa cuộn Lenis trong thời gian tải và mở khóa khi hoàn tất.
 */
export default function Preloader({ onComplete }: PreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const curtain1Ref = useRef<HTMLDivElement>(null);
  const curtain2Ref = useRef<HTMLDivElement>(null);

  const [isFinished, setIsFinished] = useState(false);
  const { stop, start } = useLenis();

  useEffect(() => {
    // Khóa cuộn màn hình khi đang preloading
    stop();

    const countObj = { value: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setIsFinished(true);
          start(); // Mở khóa cuộn sau khi loader kết thúc
          if (onComplete) {
            onComplete();
          }
        },
      });

      // 1. Đếm số phần trăm từ 0 -> 100 và kéo thanh progress
      tl.to(countObj, {
        value: 100,
        duration: 1.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (counterRef.current) {
            counterRef.current.textContent = `${Math.round(countObj.value)}%`;
          }
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${countObj.value / 100})`;
          }
        },
      });

      // 2. Nội dung chữ & logo fade out + slide up nhẹ
      tl.to([textRef.current, counterRef.current?.parentElement], {
        y: -30,
        opacity: 0,
        duration: 0.4,
        ease: 'power3.in',
        stagger: 0.05,
      }, '+=0.1');

      // 3. Rèm 2 lớp trượt lên (Curtain Slide Up) tạo chiều sâu điện ảnh
      tl.to(curtain1Ref.current, {
        yPercent: -100,
        duration: 0.75,
        ease: 'power4.inOut',
      }, '-=0.1');

      tl.to(curtain2Ref.current, {
        yPercent: -100,
        duration: 0.85,
        ease: 'power4.inOut',
      }, '-=0.65');

      // 4. Toàn bộ container ẩn đi
      tl.to(containerRef.current, {
        display: 'none',
        duration: 0,
      });
    }, containerRef);

    return () => {
      ctx.revert();
      start();
    };
  }, [stop, start, onComplete]);

  if (isFinished) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] pointer-events-auto flex items-center justify-center select-none overflow-hidden"
    >
      {/* Lớp rèm đệm phụ (Curtain 1 - Violet Dark) */}
      <div
        ref={curtain1Ref}
        className="absolute inset-0 bg-primary-950/90 backdrop-blur-md z-10 will-change-transform"
      />

      {/* Lớp rèm chính (Curtain 2 - Slate Deep Dark) */}
      <div
        ref={curtain2Ref}
        className="absolute inset-0 bg-[#090D16] z-20 flex flex-col justify-between p-8 sm:p-14 will-change-transform"
      >
        {/* Header trên của Preloader */}
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="tracking-widest uppercase font-semibold text-slate-200">ViChat v2.0 Platform</span>
          </div>
          <span className="hidden sm:inline-block tracking-wider">CREATIVE AI SAAS EXPERIENCE</span>
        </div>

        {/* Center: Brand Name & Slogan Reveal */}
        <div ref={textRef} className="text-center space-y-4 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs font-mono text-primary-300 shadow-inner">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Logo"
              className="w-5 h-5 object-contain animate-spin-slow"
            />
            <span>Khởi tạo môi trường siêu mượt...</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            ViChat{' '}
            <span className="bg-gradient-to-r from-primary-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">
              Intelligence
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-normal max-w-md mx-auto leading-relaxed">
            Hợp nhất đa kênh chat &amp; Trợ lý AI bán hàng tự động
          </p>
        </div>

        {/* Bottom: Monospace Percent Counter & Slim Progress Line */}
        <div className="space-y-4">
          <div className="flex items-end justify-between font-mono">
            <span className="text-[11px] uppercase tracking-widest text-slate-500">
              Loading Core Assets
            </span>
            <span
              ref={counterRef}
              className="text-4xl sm:text-6xl font-bold font-mono tracking-tighter text-white"
            >
              0%
            </span>
          </div>

          {/* Progress bar container */}
          <div className="w-full h-[2px] bg-slate-800 rounded-full overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full bg-gradient-to-r from-primary-500 via-indigo-500 to-sky-400 origin-left scale-x-0 will-change-transform"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

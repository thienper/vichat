'use client';

import React, { useEffect, useState } from 'react';

/**
 * LandingBackground: Cung cấp hiệu ứng nền sang trọng chuẩn Modern SaaS
 * - Tông màu chủ đạo: Tím Vivid Violet & Trắng tinh tế (Dark mode: Midnight Slate)
 * - Lớp lưới hairline dot grid tinh xảo
 * - Đường sóng SVG flow wave mềm mại thanh thoát lấy cảm hứng từ fwdtools
 * - Gradient radial lights phân bổ có chủ đích, không gây chói lóa
 */
export default function LandingBackground() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
      {/* 1. Subtle Dot Grid Pattern - RESTRICTED ONLY TO HERO SECTION */}
      <div
        className="absolute top-0 inset-x-0 h-[100vh] max-h-[960px] opacity-40 dark:opacity-20 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #7C3AED 1px, transparent 0)`,
          backgroundSize: '36px 36px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* 2. Atmospheric Ambient Light Glows (Tím / Indigo / Xanh nhạt tinh tế) */}
      <div
        className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[850px] h-[550px] rounded-full blur-[140px] opacity-25 dark:opacity-20 transition-transform duration-700 ease-out"
        style={{
          background: 'radial-gradient(circle, #7C3AED 0%, #6366F1 45%, transparent 70%)',
          transform: `translate(-50%, ${scrollY * 0.15}px)`,
        }}
      />

      <div
        className="absolute top-[45%] -right-[15%] w-[600px] h-[600px] rounded-full blur-[160px] opacity-20 dark:opacity-15"
        style={{
          background: 'radial-gradient(circle, #8B5CF6 0%, #38BDF8 50%, transparent 75%)',
        }}
      />

      <div
        className="absolute top-[75%] -left-[10%] w-[550px] h-[550px] rounded-full blur-[150px] opacity-20 dark:opacity-15"
        style={{
          background: 'radial-gradient(circle, #6366F1 0%, #A855F7 50%, transparent 75%)',
        }}
      />

      {/* 3. Smooth Flow Wave (SVG Vector Curve) responding to scroll */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.08]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
      >
        <defs>
          <linearGradient id="flowGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#6366F1" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="flowGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.6" />
            <stop offset="70%" stopColor="#7C3AED" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d={`M -100,${220 + Math.sin(scrollY * 0.002) * 20} C 300,${150 + Math.cos(scrollY * 0.002) * 30} 700,${340 - Math.sin(scrollY * 0.002) * 25} 1550,${200 + Math.cos(scrollY * 0.002) * 20}`}
          fill="none"
          stroke="url(#flowGrad1)"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        <path
          d={`M -100,${380 - Math.cos(scrollY * 0.002) * 25} C 400,${460 + Math.sin(scrollY * 0.002) * 35} 900,${280 - Math.cos(scrollY * 0.002) * 30} 1550,${420 + Math.sin(scrollY * 0.002) * 20}`}
          fill="none"
          stroke="url(#flowGrad2)"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

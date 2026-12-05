import React from 'react';

/**
 * LandingBackground: nền Modern SaaS (tím Vivid Violet & trắng; dark: Midnight Slate)
 * - Lưới chấm hairline dot grid (chỉ ở hero)
 * - Các vệt sáng radial-gradient mềm
 * - Đường sóng SVG tĩnh
 *
 * HIỆU NĂNG: component này nằm trong lớp `fixed` phủ toàn màn hình, nên mọi thứ
 * thay đổi bên trong đều khiến trình duyệt vẽ lại cả viewport mỗi frame cuộn.
 * Vì vậy bản này hoàn toàn TĨNH:
 *  - không lắng nghe scroll / không setState theo scrollY (trước đây re-render
 *    React + dựng lại SVG path ở MỖI sự kiện cuộn),
 *  - không dùng `filter: blur(140-160px)` (cực nặng) — radial-gradient vốn đã
 *    mờ dần về trong suốt nên nhìn gần như y hệt,
 *  - không transition transform trên layer blur.
 * Layer được đẩy lên GPU riêng (`transform-gpu`) để không bị repaint khi nội dung cuộn.
 */
export default function LandingBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none transform-gpu">
      {/* 1. Dot grid — chỉ ở hero */}
      <div
        className="absolute top-0 inset-x-0 h-[100vh] max-h-[960px] opacity-40 dark:opacity-20 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #7C3AED 1px, transparent 0)`,
          backgroundSize: '36px 36px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* 2. Ambient glows (gradient mềm, không dùng blur filter) */}
      <div
        className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[1100px] h-[750px] rounded-full opacity-25 dark:opacity-20"
        style={{
          background: 'radial-gradient(closest-side, #7C3AED 0%, rgba(99,102,241,0.55) 45%, transparent 100%)',
        }}
      />

      <div
        className="absolute top-[45%] -right-[15%] w-[800px] h-[800px] rounded-full opacity-20 dark:opacity-15"
        style={{
          background: 'radial-gradient(closest-side, #8B5CF6 0%, rgba(56,189,248,0.5) 50%, transparent 100%)',
        }}
      />

      <div
        className="absolute top-[75%] -left-[10%] w-[750px] h-[750px] rounded-full opacity-20 dark:opacity-15"
        style={{
          background: 'radial-gradient(closest-side, #6366F1 0%, rgba(168,85,247,0.5) 50%, transparent 100%)',
        }}
      />

      {/* 3. Flow wave tĩnh */}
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
          d="M -100,220 C 300,150 700,340 1550,200"
          fill="none"
          stroke="url(#flowGrad1)"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        <path
          d="M -100,380 C 400,460 900,280 1550,420"
          fill="none"
          stroke="url(#flowGrad2)"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

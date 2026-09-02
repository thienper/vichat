'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/**
 * Custom Cursor Awwwards-Standard (Phong cách 13g.fr)
 * - Tối ưu GPU qua `gsap.quickTo()` với hệ số trễ Lerp tự nhiên.
 * - Dot trung tâm + Vòng hào quang Follower co giãn khi tương tác.
 * - Tự động phát hiện màn hình cảm ứng để ẩn con trỏ và kích hoạt touch-ripple.
 */
export default function CustomCursor() {
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorFollowerRef = useRef<HTMLDivElement>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [cursorText, setCursorText] = useState<string | null>(null);

  useEffect(() => {
    // 1. Kiểm tra thiết bị cảm ứng (Touch / Mobile)
    const isTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;

    if (isTouch) {
      setIsTouchDevice(true);
      return;
    }

    const dot = cursorDotRef.current;
    const follower = cursorFollowerRef.current;
    if (!dot || !follower) return;

    // Ẩn con trỏ mặc định trên body
    document.body.classList.add('custom-cursor-active');

    // 2. Thiết lập hàm nội suy tọa độ tức thời (quickTo) siêu tối ưu của GSAP
    const setDotX = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3' });
    const setDotY = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3' });

    const setFollowerX = gsap.quickTo(follower, 'x', { duration: 0.35, ease: 'power3' });
    const setFollowerY = gsap.quickTo(follower, 'y', { duration: 0.35, ease: 'power3' });

    let isVisible = false;

    const onMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;

      if (!isVisible) {
        gsap.to([dot, follower], { opacity: 1, duration: 0.2 });
        isVisible = true;
      }

      setDotX(clientX);
      setDotY(clientY);
      setFollowerX(clientX);
      setFollowerY(clientY);
    };

    const onMouseLeave = () => {
      gsap.to([dot, follower], { opacity: 0, duration: 0.2 });
      isVisible = false;
    };

    // 3. Lắng nghe tương tác trên các phần tử (Interactive Elements)
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactiveEl = target.closest(
        'button, a, input, select, textarea, [data-cursor], [data-magnetic], .cursor-pointer'
      );

      if (interactiveEl) {
        setIsHovered(true);
        const customText = interactiveEl.getAttribute('data-cursor-text');
        if (customText) {
          setCursorText(customText);
        }
      } else {
        setIsHovered(false);
        setCursorText(null);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseover', handleMouseOver);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMouseMove);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseover', handleMouseOver);
    };
  }, []);

  if (isTouchDevice) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden select-none">
      {/* Center Precision Dot */}
      <div
        ref={cursorDotRef}
        className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 pointer-events-none transition-transform duration-150 ${
          isHovered
            ? 'w-2 h-2 bg-primary-400 scale-0'
            : 'w-2 h-2 bg-primary-500 dark:bg-primary-300'
        }`}
      />

      {/* Follower Aura Ring */}
      <div
        ref={cursorFollowerRef}
        className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 pointer-events-none flex items-center justify-center transition-all duration-300 will-change-transform ${
          isHovered
            ? 'w-14 h-14 bg-primary-500/20 dark:bg-primary-400/25 border border-primary-500/40 backdrop-blur-[1px] scale-110'
            : 'w-8 h-8 border border-primary-500/50 dark:border-primary-400/60 bg-transparent'
        }`}
      >
        {cursorText && (
          <span className="text-[9px] font-mono font-bold text-white uppercase tracking-wider scale-90">
            {cursorText}
          </span>
        )}
      </div>
    </div>
  );
}

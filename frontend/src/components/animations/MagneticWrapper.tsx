'use client';

import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';

interface MagneticWrapperProps {
  children: React.ReactElement<{ className?: string }>;
  strength?: number; // Độ hút (mặc định 0.35)
  className?: string;
}

/**
 * Component tạo hiệu ứng Magnetic (Hút chuột mượt mà) cho Buttons / Cards / Links.
 * Sử dụng GSAP `quickTo` với ease `power2.out` để vật thể chuyển động tự nhiên theo lực kéo của chuột.
 */
export default function MagneticWrapper({
  children,
  strength = 0.35,
  className = '',
}: MagneticWrapperProps) {
  const itemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = itemRef.current;
    if (!el) return;

    // Bỏ qua trên màn hình cảm ứng (mobile)
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const deltaX = (e.clientX - centerX) * strength;
      const deltaY = (e.clientY - centerY) * strength;

      xTo(deltaX);
      yTo(deltaY);
    };

    const handleMouseLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
      gsap.killTweensOf(el);
    };
  }, [strength]);

  return (
    <div ref={itemRef} className={`inline-block will-change-transform ${className}`} data-magnetic="true">
      {children}
    </div>
  );
}

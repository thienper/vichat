'use client';

import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface TextRevealProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  triggerOnScroll?: boolean;
  highlightWords?: string[];
  highlightClassName?: string;
}

/**
 * Component Text Reveal Stagger theo chuẩn Awwwards/FWA (Phong cách 13g.fr)
 * - Tách từ thành các mask dòng `overflow-hidden` để chữ trượt mượt mà từ dưới lên.
 * - Hỗ trợ kích hoạt tự động theo ScrollTrigger hoặc chạy ngay sau khi Preloader kết thúc.
 */
export default function TextReveal({
  text,
  className = '',
  delay = 0,
  stagger = 0.04,
  duration = 0.8,
  as: Component = 'div',
  triggerOnScroll = true,
  highlightWords = [],
  highlightClassName = 'bg-gradient-to-r from-primary via-indigo-500 to-sky-500 bg-clip-text text-transparent',
}: TextRevealProps) {
  const containerRef = useRef<HTMLElement>(null);

  const words = text.split(' ');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    const el = containerRef.current;
    if (!el) return;

    const wordElements = el.querySelectorAll('.reveal-word-inner');

    const ctx = gsap.context(() => {
      const animProps = {
        y: '0%',
        opacity: 1,
        duration,
        stagger,
        delay,
        ease: 'power4.out',
      };

      if (triggerOnScroll) {
        gsap.to(wordElements, {
          ...animProps,
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        });
      } else {
        gsap.to(wordElements, animProps);
      }
    }, el);

    return () => {
      ctx.revert();
    };
  }, [delay, stagger, duration, triggerOnScroll]);

  return (
    <Component
      ref={containerRef as unknown as React.RefObject<HTMLDivElement>}
      className={`inline-block ${className}`}
    >
      {words.map((word, idx) => {
        const isHighlighted = highlightWords.some(
          (hw) => hw.toLowerCase() === word.toLowerCase() || word.toLowerCase().includes(hw.toLowerCase())
        );

        return (
          <span
            key={idx}
            className="inline-block overflow-hidden align-top mr-[0.28em] pb-[0.08em]"
          >
            <span
              className={`reveal-word-inner inline-block translate-y-[110%] opacity-0 will-change-transform ${
                isHighlighted ? highlightClassName : ''
              }`}
            >
              {word}
            </span>
          </span>
        );
      })}
    </Component>
  );
}

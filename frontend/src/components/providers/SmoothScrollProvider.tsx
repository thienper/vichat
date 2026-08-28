'use client';

import React, { createContext, useContext, useMemo } from 'react';
import Lenis from 'lenis';
import { useSmoothScroll, SmoothScrollOptions } from '@/hooks/useSmoothScroll';

interface SmoothScrollContextType {
  lenis: Lenis | null;
  scrollTo: (target: string | HTMLElement | number, options?: Parameters<Lenis['scrollTo']>[1]) => void;
  stop: () => void;
  start: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextType>({
  lenis: null,
  scrollTo: () => {},
  stop: () => {},
  start: () => {},
});

export const useLenis = () => useContext(SmoothScrollContext);

interface SmoothScrollProviderProps extends SmoothScrollOptions {
  children: React.ReactNode;
}

/**
 * Provider cấp cao quản lý Smooth Scroll toàn cục cho toàn bộ ứng dụng Next.js.
 * Cho phép các components con truy cập `useLenis()` để kích hoạt programmatic scroll mượt mà.
 */
export function SmoothScrollProvider({
  children,
  lerp = 0.09,
  duration = 1.2,
  smoothWheel = true,
  wheelMultiplier = 1.0,
  touchMultiplier = 1.5,
}: SmoothScrollProviderProps) {
  const scrollControls = useSmoothScroll({
    lerp,
    duration,
    smoothWheel,
    wheelMultiplier,
    touchMultiplier,
  });

  const value = useMemo(
    () => ({
      lenis: scrollControls.lenis,
      scrollTo: scrollControls.scrollTo,
      stop: scrollControls.stop,
      start: scrollControls.start,
    }),
    [scrollControls.lenis, scrollControls.scrollTo, scrollControls.stop, scrollControls.start]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

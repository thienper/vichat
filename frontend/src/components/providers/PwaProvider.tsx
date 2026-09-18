'use client';

import React, { useEffect } from 'react';

export function PwaProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          // Check for service worker updates
          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (installingWorker) {
              installingWorker.onstatechange = () => {
                if (
                  installingWorker.state === 'installed' &&
                  navigator.serviceWorker.controller
                ) {
                  // New content is available; can show reload banner or auto-skipWaiting
                  installingWorker.postMessage({ type: 'SKIP_WAITING' });
                }
              };
            }
          };
        })
        .catch((err) => {
          console.warn('[PWA] Service worker registration error:', err);
        });

      // Clear app badge when window is focused
      const handleFocus = (): void => {
        if (typeof navigator.clearAppBadge === 'function') {
          navigator.clearAppBadge().catch(() => {});
        }
      };

      // Lắng nghe message từ Service Worker khi user click notification background
      // SW gửi 'vichat-open-conv' → navigate tới conversation tương ứng
      const handleSwMessage = (event: MessageEvent): void => {
        if (event.data?.type === 'vichat-open-conv' && event.data?.url) {
          window.location.href = event.data.url;
        }
      };

      window.addEventListener('focus', handleFocus);
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
      return () => {
        window.removeEventListener('focus', handleFocus);
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      };
    }
  }, []);

  return <>{children}</>;
}

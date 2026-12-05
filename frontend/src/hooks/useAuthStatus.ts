'use client';

import { useSyncExternalStore } from 'react';
import { AuthService } from '@/services/auth.service';

/**
 * In-memory cached authentication state.
 * Survives across client-side SPA navigations (e.g. between / and /blog),
 * preventing component remounts from resetting to `false` and causing the CTA button
 * to flicker from "Dashboard" to "Dùng thử miễn phí".
 */
let cachedAuthState: boolean | null = null;
const authListeners = new Set<() => void>();

function notifyAuthChange() {
  cachedAuthState = typeof window !== 'undefined' ? AuthService.isAuthenticated() : false;
  if (typeof document !== 'undefined') {
    if (cachedAuthState) document.documentElement.setAttribute('data-auth', '1');
    else document.documentElement.removeAttribute('data-auth');
  }
  authListeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'accessToken') {
      notifyAuthChange();
    }
  });

  window.addEventListener('vichat:auth-updated', () => {
    notifyAuthChange();
  });
}

function subscribe(callback: () => void) {
  authListeners.add(callback);
  return () => {
    authListeners.delete(callback);
  };
}

function getSnapshot(): boolean {
  if (cachedAuthState === null) {
    cachedAuthState = typeof window !== 'undefined' ? AuthService.isAuthenticated() : false;
  }
  return cachedAuthState;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Custom hook providing a persistent, reactive authentication status.
 * - On initial SSR: safely resolves to false (matching server HTML).
 * - On client hydration & client-side route transitions: resolves instantly to true/false
 *   from in-memory cache without delaying for useEffect, completely eliminating visual flicker.
 */
export function useAuthStatus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

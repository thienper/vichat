'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { PushService } from '@/services/push.service';
import toast from 'react-hot-toast';

/**
 * Chuyển chuỗi base64 URL-safe thành mảng Uint8Array để truyền vào PushManager.subscribe
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Gửi endpoint + token cho Service Worker để SW dùng khi fetch unread-summary
 */
function sendTokenToSW(endpoint: string, token: string): void {
  if (!navigator.serviceWorker?.controller) return;
  navigator.serviceWorker.controller.postMessage({
    type: 'PUSH_TOKEN',
    endpoint,
    token,
  });
}

export interface UsePushNotificationReturn {
  isSupported: boolean;
  isSubscribed: boolean;
  permission: NotificationPermission;
  isLoading: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  subscription: PushSubscription | null;
  subscribeUser: () => Promise<boolean>;
  unsubscribeUser: () => Promise<boolean>;
  sendTestPush: (customTitle?: string, customBody?: string) => Promise<boolean>;
  refreshState: () => Promise<void>;
  isSendingTest: boolean;
}

export function usePushNotification(): UsePushNotificationReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = useState(true);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);

  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const autoPromptedRef = useRef(false);

  // 1. Kiểm tra môi trường thiết bị & khả năng hỗ trợ PWA / Web Push
  const checkEnvironment = useCallback(() => {
    if (typeof window === 'undefined') return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIPad = /ipad/.test(ua) || (ua.includes('macintosh') && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
    const iosDevice = /iphone|ipad|ipod/.test(ua) || isIPad;
    const androidDevice = /android/.test(ua);

    setIsIOS(iosDevice);
    setIsAndroid(androidDevice);

    const standaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://');

    setIsStandalone(standaloneMode);

    const supported =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;

    setIsSupported(supported);

    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // 2. Đăng ký Service Worker và kiểm tra Subscription hiện tại
  const refreshState = useCallback(async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const readyReg = await navigator.serviceWorker.ready;
      const currentSub = await readyReg.pushManager.getSubscription();

      setSubscription(currentSub);
      setIsSubscribed(!!currentSub);

      if ('Notification' in window) {
        setPermission(Notification.permission);
      }

      // Nếu đã có subscription → gửi token cho SW (trường hợp reload page)
      if (currentSub?.endpoint) {
        try {
          const { token } = await PushService.getEndpointToken(currentSub.endpoint);
          sendTokenToSW(currentSub.endpoint, token);
        } catch {
          // Token lấy lỗi — SW sẽ hiện notification mặc định
        }
      }
    } catch (err) {
      console.warn('[PushHook] Error checking push subscription:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkEnvironment();
    refreshState();
  }, [checkEnvironment, refreshState]);

  // 3. Heartbeat ping định kỳ 30s khi tab active để cập nhật lastSeenAt
  useEffect(() => {
    if (!isSubscribed || !subscription) {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
      return;
    }

    const doPing = async (): Promise<void> => {
      if (document.visibilityState === 'visible' && subscription?.endpoint) {
        try {
          await PushService.ping(subscription.endpoint);
        } catch {
          // Silent heartbeat error
        }
      }
    };

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') {
        doPing();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    doPing();

    pingIntervalRef.current = setInterval(doPing, 30000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
    };
  }, [isSubscribed, subscription]);

  // 4. Hàm đăng ký nhận thông báo đẩy (Subscribe) — manual & auto
  const subscribeUser = useCallback(async (): Promise<boolean> => {
    // iOS/iPadOS: Apple bắt buộc phải chạy dưới dạng Standalone Web App
    if (isIOS && !isStandalone) {
      toast(
        'Trên iPhone/iPad (iOS 16.4+), Apple yêu cầu bạn mở bằng Safari và chọn "Thêm vào Màn hình chính", sau đó mở app từ Màn hình chính để bật thông báo.',
        { icon: '📱', duration: 7000 },
      );
      return false;
    }

    if (!isSupported) {
      toast.error('Trình duyệt hoặc thiết bị của bạn không hỗ trợ Web Push Notification.');
      return false;
    }

    try {
      setIsLoading(true);

      // Xin quyền — dùng cả callback pattern (Safari cũ) và Promise
      let perm: NotificationPermission = Notification.permission;
      if (perm !== 'granted') {
        perm = await new Promise<NotificationPermission>((resolve) => {
          let handled = false;
          const after = (res: NotificationPermission): void => {
            if (handled) return;
            handled = true;
            resolve(res);
          };
          try {
            const p = Notification.requestPermission(after);
            if (p && typeof p.then === 'function') p.then(after);
          } catch {
            resolve('denied');
          }
        });
      }
      setPermission(perm);

      if (perm !== 'granted') {
        toast.error('Bạn đã từ chối quyền thông báo. Vui lòng mở cài đặt trình duyệt để cấp quyền.');
        setIsLoading(false);
        return false;
      }

      // Lấy VAPID Public Key từ backend
      const config = await PushService.getConfig();
      if (!config.isConfigured || !config.publicKey) {
        toast.error('Hệ thống máy chủ chưa cấu hình VAPID Key. Vui lòng liên hệ quản trị viên.');
        setIsLoading(false);
        return false;
      }

      // Đăng ký với PushManager (hoặc lấy lại subscription hiện có)
      const readyReg = await navigator.serviceWorker.ready;
      let activeSub = await readyReg.pushManager.getSubscription();

      if (!activeSub) {
        const convertedKey = urlBase64ToUint8Array(config.publicKey);
        activeSub = await readyReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedKey as unknown as BufferSource,
        });
      }

      const subJson = activeSub.toJSON();
      if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
        throw new Error('Không lấy được thông tin khóa mã hóa từ trình duyệt.');
      }

      // Gửi subscription lên backend (Prisma upsert đảm bảo DB luôn có bản ghi)
      const result = await PushService.subscribe({
        endpoint: subJson.endpoint,
        keys: { p256dh: subJson.keys.p256dh, auth: subJson.keys.auth },
        userAgent: window.navigator.userAgent,
      });

      // Gửi endpoint token cho SW để dùng fetch unread-summary
      sendTokenToSW(subJson.endpoint, result.endpointToken);

      setSubscription(activeSub);
      setIsSubscribed(true);
      toast.success('Đã kích hoạt thông báo đẩy Web Push thành công!');
      return true;
    } catch (err) {
      console.error('[PushHook] Failed to subscribe:', err);
      toast.error(`Không thể kích hoạt thông báo: ${(err as Error).message}`);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, isIOS, isStandalone]);

  // 5. AUTO-REQUEST: Tự xin quyền thông báo khi mở app PWA lần đầu (standalone mode)
  //    iOS BẮT BUỘC cài PWA + cử chỉ người dùng → dùng click / touchend event.
  //    Android/Desktop: hỏi quyền ngay khi standalone.
  useEffect(() => {
    if (autoPromptedRef.current) return;
    if (!isSupported || isSubscribed || isLoading) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const currentPerm = Notification.permission;
    if (currentPerm === 'granted' || currentPerm === 'denied') return;

    // Chỉ tự động hỏi khi đang ở standalone mode (đã cài PWA)
    const standaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (!standaloneMode) return;

    // Kiểm tra đã hỏi lần trước chưa
    try {
      if (localStorage.getItem('vichat_push_asked') === '1') return;
    } catch { /* localStorage blocked */ }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(ua) ||
      (ua.includes('macintosh') && navigator.maxTouchPoints > 1);

    if (isIOSDevice) {
      // iOS BẮT BUỘC có cử chỉ người dùng → lắng nghe cả click lẫn touchend đầu tiên
      let asked = false;
      const onFirstInteraction = (): void => {
        if (asked) return;
        asked = true;
        autoPromptedRef.current = true;
        document.removeEventListener('click', onFirstInteraction, true);
        document.removeEventListener('touchend', onFirstInteraction, true);
        try { localStorage.setItem('vichat_push_asked', '1'); } catch { /* ignore */ }

        // Dùng cả callback pattern (Safari cũ) và Promise pattern
        try {
          const afterPerm = (res: NotificationPermission): void => {
            if (res === 'granted') {
              setPermission('granted');
              // Kích hoạt subscribe ngay khi được cấp quyền (giống Zenbox)
              subscribeUser();
            }
          };
          const p = Notification.requestPermission(afterPerm);
          if (p && typeof p.then === 'function') {
            p.then(afterPerm);
          }
        } catch { /* ignore */ }
      };
      document.addEventListener('click', onFirstInteraction, true);
      document.addEventListener('touchend', onFirstInteraction, true);

      return () => {
        document.removeEventListener('click', onFirstInteraction, true);
        document.removeEventListener('touchend', onFirstInteraction, true);
      };
    } else {
      // Android/Desktop: hỏi quyền ngay (không cần cử chỉ)
      autoPromptedRef.current = true;
      try { localStorage.setItem('vichat_push_asked', '1'); } catch { /* ignore */ }
      Notification.requestPermission().then((res) => {
        setPermission(res);
        if (res === 'granted') {
          subscribeUser();
        }
      }).catch(() => { /* ignore */ });
    }
  }, [isSupported, isSubscribed, isLoading, subscribeUser]);

  // 6. Tự động đảm bảo subscription đã đồng bộ lên backend khi đã có quyền
  useEffect(() => {
    if (!isSupported || isSubscribed || isLoading) return;
    if (permission !== 'granted') return;

    const standaloneMode =
      typeof window !== 'undefined' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true);
    if (!standaloneMode) return;

    // Auto subscribe khi đã có quyền: luôn sync với backend
    const doAutoSubscribe = async (): Promise<void> => {
      try {
        const config = await PushService.getConfig();
        if (!config.isConfigured || !config.publicKey) return;

        const readyReg = await navigator.serviceWorker.ready;
        let activeSub = await readyReg.pushManager.getSubscription();

        if (!activeSub) {
          const convertedKey = urlBase64ToUint8Array(config.publicKey);
          activeSub = await readyReg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: convertedKey as unknown as BufferSource,
          });
        }

        const subJson = activeSub.toJSON();
        if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) return;

        // Luôn gửi lên backend (Prisma upsert) để đảm bảo DB có bản ghi
        const result = await PushService.subscribe({
          endpoint: subJson.endpoint,
          keys: { p256dh: subJson.keys.p256dh, auth: subJson.keys.auth },
          userAgent: window.navigator.userAgent,
        });

        // Gửi endpoint token cho SW
        sendTokenToSW(subJson.endpoint, result.endpointToken);

        setSubscription(activeSub);
        setIsSubscribed(true);
      } catch (err) {
        console.warn('[PushHook] Auto-subscribe failed:', err);
      }
    };

    doAutoSubscribe();
  }, [isSupported, isSubscribed, isLoading, permission]);

  // 7. Hàm hủy đăng ký nhận thông báo (Unsubscribe)
  const unsubscribeUser = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      const readyReg = await navigator.serviceWorker.ready;
      const currentSub = await readyReg.pushManager.getSubscription();

      if (currentSub) {
        const endpoint = currentSub.endpoint;
        await currentSub.unsubscribe();
        await PushService.unsubscribe(endpoint);
      }

      setSubscription(null);
      setIsSubscribed(false);
      toast.success('Đã tắt thông báo đẩy trên thiết bị này.');
      return true;
    } catch (err) {
      console.error('[PushHook] Failed to unsubscribe:', err);
      toast.error(`Không thể hủy thông báo: ${(err as Error).message}`);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 8. Gửi thông báo đẩy thử nghiệm — với loading state
  const sendTestPush = useCallback(
    async (customTitle?: string, customBody?: string): Promise<boolean> => {
      try {
        setIsSendingTest(true);
        const res = await PushService.testPush({
          title: customTitle || 'VieChat Notification Test',
          body: customBody || 'Thông báo đẩy Web Push VAPID đang hoạt động chuẩn xác trên thiết bị!',
          url: '/dashboard/inbox',
        });

        if (res.success) {
          // Hiện chi tiết HTTP codes theo từng nền tảng để debug rõ ràng
          const diagInfo = res.diagnostics?.map(
            (d: { endpoint: string; httpCode: number; error?: string }) => {
              const platform = d.endpoint.includes('apple') ? 'iOS' : d.endpoint.includes('fcm') ? 'Android' : 'Thiết bị';
              return `${platform}: HTTP ${d.httpCode}${d.error && d.httpCode !== 201 ? ` (${d.error})` : ''}`;
            }
          ).join(' | ') || '';
          toast.success(
            `Đã gửi thông báo test! (${res.result.sent}/${res.result.total} thiết bị)${diagInfo ? ` [${diagInfo}]` : ''}`
          );
          return true;
        } else {
          // Hiện chi tiết lỗi để debug iOS
          const diagInfo = res.diagnostics?.map(
            (d: { endpoint: string; httpCode: number; error?: string }) => {
              const platform = d.endpoint.includes('apple') ? 'iOS' : d.endpoint.includes('fcm') ? 'Android' : 'Other';
              return `${platform}: HTTP ${d.httpCode}${d.error ? ` (${d.error})` : ''}`;
            }
          ).join('\n') || '';
          toast.error(
            `Push thất bại (${res.result.failed}/${res.result.total}).${diagInfo ? `\n${diagInfo}` : ''}\nKiểm tra: đã cấp quyền + cài PWA?`,
            { duration: 8000 }
          );
          return false;
        }
      } catch (err) {
        toast.error(`Lỗi gửi test push: ${(err as Error).message}`);
        return false;
      } finally {
        setIsSendingTest(false);
      }
    },
    [],
  );

  return {
    isSupported,
    isSubscribed,
    permission,
    isLoading,
    isIOS,
    isAndroid,
    isStandalone,
    subscription,
    subscribeUser,
    unsubscribeUser,
    sendTestPush,
    refreshState,
    isSendingTest,
  };
}

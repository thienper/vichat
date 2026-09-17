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

  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Kiểm tra môi trường thiết bị & khả năng hỗ trợ PWA / Web Push
  const checkEnvironment = useCallback(() => {
    if (typeof window === 'undefined') return;

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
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
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      swRegistrationRef.current = reg;

      // Đợi Service Worker sẵn sàng
      const readyReg = await navigator.serviceWorker.ready;
      const currentSub = await readyReg.pushManager.getSubscription();

      setSubscription(currentSub);
      setIsSubscribed(!!currentSub);

      if ('Notification' in window) {
        setPermission(Notification.permission);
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

    const doPing = async () => {
      if (document.visibilityState === 'visible' && subscription?.endpoint) {
        try {
          await PushService.ping(subscription.endpoint);
        } catch {
          // Silent heartbeat error
        }
      }
    };

    // Ping ngay khi tab được focus / chuyển active
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        doPing();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    doPing(); // Ping ngay lần đầu

    pingIntervalRef.current = setInterval(doPing, 30000); // 30s interval

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
    };
  }, [isSubscribed, subscription]);

  // 4. Hàm đăng ký nhận thông báo đẩy (Subscribe)
  const subscribeUser = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      toast.error('Trình duyệt hoặc thiết bị của bạn không hỗ trợ Web Push Notification.');
      return false;
    }

    // Đối với iOS: cảnh báo nếu chưa cài ra màn hình chính
    if (isIOS && !isStandalone) {
      toast(
        'Trên iPhone/iPad (iOS 16.4+), bạn cần thêm ứng dụng vào Màn hình chính trước khi bật thông báo đẩy.',
        { icon: '📱', duration: 6000 },
      );
    }

    try {
      setIsLoading(true);

      // Xin quyền thông báo từ trình duyệt
      const perm = await Notification.requestPermission();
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

      // Đăng ký với PushManager của trình duyệt
      const readyReg = await navigator.serviceWorker.ready;
      const convertedKey = urlBase64ToUint8Array(config.publicKey);

      const newSub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey as unknown as BufferSource,
      });

      const subJson = newSub.toJSON();
      if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
        throw new Error('Không lấy được thông tin khóa mã hóa từ trình duyệt.');
      }

      // Gửi subscription lên backend lưu trữ
      await PushService.subscribe({
        endpoint: subJson.endpoint,
        keys: {
          p256dh: subJson.keys.p256dh,
          auth: subJson.keys.auth,
        },
        userAgent: window.navigator.userAgent,
      });

      setSubscription(newSub);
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

  // 5. Hàm hủy đăng ký nhận thông báo (Unsubscribe)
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

  // 6. Gửi thông báo đẩy thử nghiệm
  const sendTestPush = useCallback(
    async (customTitle?: string, customBody?: string): Promise<boolean> => {
      try {
        const res = await PushService.testPush({
          title: customTitle || '🔔 VieChat Notification Test',
          body: customBody || 'Thông báo đẩy Web Push VAPID đang hoạt động chuẩn xác trên thiết bị!',
          url: '/dashboard/inbox',
        });

        if (res.success) {
          toast.success('Đã gửi thông báo test! Hãy kiểm tra màn hình của bạn.');
          return true;
        } else {
          toast.error('Gửi thông báo thất bại. Hãy chắc chắn bạn đã cấp quyền và đăng ký thiết bị.');
          return false;
        }
      } catch (err) {
        toast.error(`Lỗi gửi test push: ${(err as Error).message}`);
        return false;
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
  };
}

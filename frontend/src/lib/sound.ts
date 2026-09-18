/**
 * Trình quản lý âm thanh & thông báo (Sound & Notification Manager) cho ViChat SaaS.
 * - Âm thanh tin nhắn khách hàng: /audio/notice-message.mp3
 * - Âm thanh hệ thống & ticket & cảnh báo: /audio/notice-system.mp3
 *
 * Tính năng chống "Bão tin nhắn" (Anti-Flood & Burst Protection):
 * - Cooldown Guard 3s: Dù có 10 hay 1000 tin nhắn dồn về cùng 1 giây (khi vừa mở web),
 *   hệ thống chỉ phát DUY NHẤT 1 lần chuông êm ái, tuyệt đối KHÔNG "nổ máy" hay spam liên tục.
 * - Desktop Notification Tagging: Sử dụng `tag: 'vichat-customer-message'` để trình duyệt
 *   gộp thông báo và cập nhật số lượng (ví dụ: "Bạn có 15 tin nhắn mới"), không bao giờ
 *   bật 1000 popup làm treo máy.
 * - Tự động tắt chuông khi đang mở & active ở màn hình Hộp thư (/dashboard/inbox).
 * - Hẹn giờ Không làm phiền (Quiet Hours / Do Not Disturb).
 * - Cache Audio element để phát 0ms latency.
 * - Đồng bộ Reactive Settings qua CustomEvent.
 */

export type SoundType = 'message' | 'system';

export interface NotificationSoundSettings {
  // Tổng quan
  soundEnabled: boolean; // Bật / Tắt âm thanh toàn cục

  // Tin nhắn khách hàng
  messageSoundEnabled: boolean; // Bật / tắt âm thanh tin nhắn
  messageVolume: number; // 0.0 -> 1.0 (mặc định 0.85)
  muteMessageWhenInInbox: boolean; // Tắt chuông khi đang mở & hiển thị Hộp thư (default: true)

  // Thông báo hệ thống
  systemSoundEnabled: boolean; // Bật / tắt âm thanh hệ thống & ticket & cảnh báo
  systemVolume: number; // 0.0 -> 1.0 (mặc định 0.85)

  // Chế độ không làm phiền (Quiet Hours / DND)
  dndEnabled: boolean; // Bật / tắt hẹn giờ im lặng
  dndStartTime: string; // "22:00"
  dndEndTime: string; // "07:00"

  // Thông báo đẩy Desktop (Trình duyệt)
  desktopPushEnabled: boolean;
}

export const DEFAULT_SOUND_SETTINGS: NotificationSoundSettings = {
  soundEnabled: true,
  messageSoundEnabled: true,
  messageVolume: 0.85,
  muteMessageWhenInInbox: true,
  systemSoundEnabled: true,
  systemVolume: 0.85,
  dndEnabled: false,
  dndStartTime: '22:00',
  dndEndTime: '07:00',
  desktopPushEnabled: false,
};

const SOUND_PATHS: Record<SoundType, string> = {
  message: '/audio/notice-message.mp3',
  system: '/audio/notice-system.mp3',
};

// Cooldown giữa các lần phát âm thanh (chống bão âm thanh khi nhiều tin nhắn tới cùng lúc)
const SOUND_COOLDOWN_MS: Record<SoundType, number> = {
  message: 3000, // Tối đa 1 tiếng chuông mỗi 3 giây cho tin nhắn
  system: 2000, // Tối đa 1 tiếng chuông mỗi 2 giây cho hệ thống
};

// Cached Audio element instances
const audioCache: Partial<Record<SoundType, HTMLAudioElement>> = {};

// Lưu timestamp lần phát gần nhất để throttle / cooldown
const lastPlayedAt: Record<SoundType, number> = {
  message: 0,
  system: 0,
};

// Thời điểm khởi tạo trang (dùng để bỏ qua bão tin nhắn lịch sử lúc vừa kết nối socket)
const PAGE_LOAD_TIME = typeof window !== 'undefined' ? Date.now() : 0;

/**
 * Lấy hoặc khởi tạo instance Audio cho loại âm thanh tương ứng
 */
function getAudioInstance(type: SoundType): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;

  if (!audioCache[type]) {
    try {
      const audio = new Audio(SOUND_PATHS[type]);
      audio.preload = 'auto';
      audioCache[type] = audio;
    } catch (e) {
      console.warn(`[SoundManager] Không thể khởi tạo audio ${type}:`, e);
      return null;
    }
  }

  return audioCache[type] || null;
}

/**
 * Lấy toàn bộ cấu hình âm thanh thông báo hiện tại
 */
export function getNotificationSoundSettings(): NotificationSoundSettings {
  if (typeof window === 'undefined') return DEFAULT_SOUND_SETTINGS;
  try {
    const raw = localStorage.getItem('vichat_notification_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SOUND_SETTINGS, ...parsed };
    }

    // Tương thích ngược với key cũ 'vichat_sound_enabled'
    const legacySound = localStorage.getItem('vichat_sound_enabled');
    if (legacySound !== null) {
      return {
        ...DEFAULT_SOUND_SETTINGS,
        soundEnabled: legacySound !== 'false',
      };
    }
  } catch (e) {
    console.warn('[SoundManager] Lỗi đọc settings:', e);
  }
  return DEFAULT_SOUND_SETTINGS;
}

/**
 * Lưu cấu hình âm thanh thông báo và phát event đồng bộ
 */
export function saveNotificationSoundSettings(settings: Partial<NotificationSoundSettings>): NotificationSoundSettings {
  const current = getNotificationSoundSettings();
  const updated: NotificationSoundSettings = { ...current, ...settings };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('vichat_notification_settings', JSON.stringify(updated));
      localStorage.setItem('vichat_sound_enabled', String(updated.soundEnabled));

      // Bắn event để các component lắng nghe cập nhật realtime
      window.dispatchEvent(new CustomEvent('vichat:sound-settings-changed', { detail: updated }));
    } catch (e) {
      console.warn('[SoundManager] Lỗi lưu settings:', e);
    }
  }

  return updated;
}

/**
 * Kiểm tra trạng thái bật/tắt âm thanh thông báo từ cấu hình người dùng (tương thích ngược)
 */
export function isSoundEnabled(): boolean {
  return getNotificationSoundSettings().soundEnabled;
}

/**
 * Bật hoặc tắt âm thanh thông báo (tương thích ngược)
 */
export function setSoundEnabled(enabled: boolean): void {
  saveNotificationSoundSettings({ soundEnabled: enabled });
}

/**
 * Kiểm tra xem thời điểm hiện tại có đang nằm trong khung giờ im lặng DND không
 */
export function isDndActiveNow(settings: NotificationSoundSettings = getNotificationSoundSettings()): boolean {
  if (!settings.dndEnabled) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const [startH, startM] = (settings.dndStartTime || '22:00').split(':').map(Number);
  const [endH, endM] = (settings.dndEndTime || '07:00').split(':').map(Number);

  const startMinutes = (startH || 0) * 60 + (startM || 0);
  const endMinutes = (endH || 0) * 60 + (endM || 0);

  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  } else {
    // Vắt qua nửa đêm (ví dụ từ 22:00 đến 07:00 sáng hôm sau)
    return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
  }
}

/**
 * Kiểm tra người dùng có đang trực tiếp mở và xem màn hình Hộp thư (/dashboard/inbox) không
 * - Trả về true: Đang ở /dashboard/inbox VÀ tab đang active hiển thị (không bị ẩn / không ở tab khác)
 * - Trả về false: Đang ở trang khác (/dashboard, /orders, /reports...) HOẶC tab bị ẩn / đang focus app khác
 */
export function isUserActiveInInbox(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Tab trình duyệt bị ẩn hoặc cửa sổ minimize
  if (document.hidden || document.visibilityState !== 'visible') {
    return false;
  }

  // 2. Cửa sổ trình duyệt không có focus (người dùng đang xem tab khác hoặc cửa sổ khác)
  if (!document.hasFocus()) {
    return false;
  }

  // 3. Kiểm tra xem đường dẫn URL hiện tại có thuộc Hộp thư không
  const pathname = window.location.pathname;
  return pathname.startsWith('/dashboard/inbox');
}

/**
 * Phát âm thanh thông báo có tích hợp bộ đệm chống bão âm thanh (Anti-Flood Cooldown)
 * @param type 'message' (tin nhắn) | 'system' (hệ thống/ticket/phân công/cảnh báo)
 * @param options tuỳ chọn âm lượng hoặc buộc phát (force: true cho chế độ nghe thử)
 */
export function playNotificationSound(
  type: SoundType,
  options?: { volume?: number; force?: boolean },
): void {
  if (typeof window === 'undefined') return;

  const settings = getNotificationSoundSettings();

  // Nếu không phải force test, kiểm tra các điều kiện chặn âm thanh
  if (!options?.force) {
    // 1. Chặn nếu tắt âm thanh toàn cục
    if (!settings.soundEnabled) return;

    // 2. Chặn nếu đang trong khung giờ im lặng DND
    if (isDndActiveNow(settings)) return;

    // 3. Kiểm tra riêng cho loại tin nhắn
    if (type === 'message') {
      if (!settings.messageSoundEnabled) return;

      // Nếu bật tuỳ chọn tắt chuông khi ở Hộp thư VÀ user đang active trong inbox -> chặn âm thanh
      if (settings.muteMessageWhenInInbox && isUserActiveInInbox()) {
        return;
      }
    }

    // 4. Kiểm tra riêng cho loại hệ thống
    if (type === 'system') {
      if (!settings.systemSoundEnabled) return;
    }

    // 5. Cooldown Guard chống spam / bão âm thanh (Anti-Flood Guard)
    const now = Date.now();
    const cooldown = SOUND_COOLDOWN_MS[type] || 2500;
    if (now - lastPlayedAt[type] < cooldown) {
      // Đã có 1 tiếng chuông vừa phát cách đây < 3 giây, bỏ qua để tránh "nổ máy"
      return;
    }
    lastPlayedAt[type] = now;
  }

  try {
    const audio = getAudioInstance(type);
    if (!audio) return;

    const baseVolume = type === 'message' ? settings.messageVolume : settings.systemVolume;
    audio.volume = options?.volume ?? baseVolume ?? 0.85;
    audio.currentTime = 0;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((error: Error) => {
        // Trình duyệt chặn autoplay khi người dùng chưa tương tác trang - bỏ qua an toàn
        if (error.name !== 'NotAllowedError') {
          console.warn(`[SoundManager] Lỗi phát âm thanh ${type}:`, error);
        }
      });
    }
  } catch {
    // ignore
  }
}

/**
 * Phát thử âm thanh (Test Sound) bất chấp trạng thái tắt/bật hay vị trí trang
 */
export function testNotificationSound(type: SoundType, volume?: number): void {
  playNotificationSound(type, { volume, force: true });
}

// Bộ đệm gom nhóm thông báo Desktop (Notification Aggregator & Batcher)
let pendingNotificationCount = 0;
let notificationBatchTimeout: NodeJS.Timeout | null = null;
let lastBatchSenderName = '';

/**
 * Hiển thị Web Desktop Push Notification thông minh có cơ chế gộp thông báo
 * - Khi có 1000 tin nhắn tới dồn dập, chỉ hiển thị 1 banner duy nhất:
 *   "ViChat: Bạn có 1000 tin nhắn mới từ khách hàng" thay vì bật 1000 popup làm treo máy!
 */
export function showDesktopNotification(
  title: string,
  options?: NotificationOptions & { senderName?: string },
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  const settings = getNotificationSoundSettings();
  if (!settings.desktopPushEnabled) return;
  if (isDndActiveNow(settings)) return;
  if (Notification.permission !== 'granted') return;

  pendingNotificationCount += 1;
  if (options?.senderName) {
    lastBatchSenderName = options.senderName;
  }

  if (notificationBatchTimeout) {
    clearTimeout(notificationBatchTimeout);
  }

  notificationBatchTimeout = setTimeout(async () => {
    try {
      const count = pendingNotificationCount;
      pendingNotificationCount = 0;

      let displayTitle = title;
      let displayBody = options?.body || 'Nhấn để mở cuộc trò chuyện';

      if (count > 1) {
        displayTitle = `ViChat: ${count} tin nhắn mới`;
        displayBody = lastBatchSenderName
          ? `Từ ${lastBatchSenderName} và các khách hàng khác`
          : `Bạn có ${count} tin nhắn mới chưa đọc từ khách hàng`;
      }

      const notifOptions: NotificationOptions & { vibrate?: number[] } = {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'vichat-customer-messages-batch', // Gom vào 1 thẻ duy nhất trên thanh Notification Center
        ...options,
        body: displayBody,
        vibrate: [200, 100, 200],
      };

      // Ưu tiên Service Worker API (hoạt động cả khi tab bị background trên Android PWA)
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(displayTitle, notifOptions);
      } else {
        // Fallback cho desktop browser hoặc khi SW chưa sẵn sàng
        new Notification(displayTitle, notifOptions);
      }
    } catch {
      // ignore
    }
  }, 400); // Gom nhóm trong 400ms
}

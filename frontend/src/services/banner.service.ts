import { ApiService } from './api.service';

export interface BannerSlideItem {
  imageUrl: string;
  title?: string;
  description?: string;
  linkUrl?: string;
  ctaText?: string;
}

export interface ClientBanner {
  id: string;
  title: string;
  description?: string;
  type: 'image_gif' | 'running_text' | 'rich_content' | 'image_slider' | string;
  imageUrl?: string;
  fallbackImageUrl?: string;
  sliderImages?: BannerSlideItem[];
  sliderInterval?: number;
  marqueeText?: string;
  marqueeSpeed?: number;
  backgroundColor?: string;
  textColor?: string;
  ctaText?: string;
  ctaLink?: string;
  linkUrl?: string;
  position: string;
  closeable?: boolean;
  autoCloseSeconds?: number;
  appearanceDelaySeconds?: number;
  dismissPolicy?: 'always_reload' | 'session_only' | 'time_interval' | 'never_again' | string;
  dismissCooldownMinutes?: number;
  targetPagesMode?: 'all' | 'landing_only' | 'dashboard_all' | 'auth_pages' | 'specific_urls' | string;
  targetUrls?: string[];
  modalLayout?: 'standard_card' | 'image_only' | 'split_horizontal' | 'bottom_sheet' | string;
  modalSize?: 'compact' | 'standard' | 'large' | 'wide' | 'cinema' | string;
  imageFit?: 'contain' | 'cover' | string;
  mobileLayout?: 'responsive_card' | 'bottom_sheet' | string;
  priority?: number;
}

export class BannerService {
  /** Record "Don't show today" flag for 24h */
  static setDontShowToday(bannerId: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`banner_dont_show_today_${bannerId}`, Date.now().toString());
    } catch {}
  }

  /** Check whether a banner is currently dismissed based on its dismissPolicy and user action */
  static isBannerDismissed(banner: ClientBanner): boolean {
    if (typeof window === 'undefined') return false;

    // 1. Check if user explicitly checked "Không hiển thị lại hôm nay" (24h cooldown)
    try {
      const dontShowTodayTs = localStorage.getItem(`banner_dont_show_today_${banner.id}`);
      if (dontShowTodayTs) {
        const elapsed = Date.now() - Number(dontShowTodayTs);
        if (elapsed < 24 * 60 * 60 * 1000) {
          return true;
        } else {
          localStorage.removeItem(`banner_dont_show_today_${banner.id}`);
        }
      }
    } catch {}

    // 2. Check permanent dismissal
    try {
      if (localStorage.getItem(`banner_dismiss_${banner.id}`) === 'never') {
        return true;
      }
    } catch {}

    // 3. Check session dismissal
    try {
      if (sessionStorage.getItem(`banner_dismiss_${banner.id}`) === 'true') {
        return true;
      }
    } catch {}

    // 4. Check time interval dismissal
    try {
      const dismissedAt = localStorage.getItem(`banner_dismiss_${banner.id}_ts`);
      if (dismissedAt) {
        const cooldownMs = (banner.dismissCooldownMinutes || 1440) * 60 * 1000;
        const elapsed = Date.now() - Number(dismissedAt);
        if (elapsed < cooldownMs) {
          return true;
        } else {
          localStorage.removeItem(`banner_dismiss_${banner.id}_ts`);
        }
      }
    } catch {}

    const policy = banner.dismissPolicy || 'always_reload';
    if (policy === 'always_reload') {
      return false;
    }

    return false;
  }

  /** Record dismissal in storage according to dismissPolicy */
  static dismissBanner(banner: ClientBanner): void {
    if (typeof window === 'undefined') return;

    const policy = banner.dismissPolicy || 'always_reload';

    if (policy === 'session_only') {
      try {
        sessionStorage.setItem(`banner_dismiss_${banner.id}`, 'true');
      } catch {}
      return;
    }

    if (policy === 'never_again') {
      try {
        localStorage.setItem(`banner_dismiss_${banner.id}`, 'never');
      } catch {}
      return;
    }

    if (policy === 'time_interval') {
      try {
        localStorage.setItem(`banner_dismiss_${banner.id}_ts`, Date.now().toString());
      } catch {}
      return;
    }
  }


  /** Fetch active banners for a specific position, passing current pathname for targeted page filtering */
  static async getActiveBanners(position: string, pathname?: string): Promise<ClientBanner[]> {
    try {
      const currentPath = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
      const url = `/banners/active?position=${encodeURIComponent(position)}&pathname=${encodeURIComponent(currentPath)}`;
      const res = await ApiService.get<ClientBanner[]>(url);
      return res || [];
    } catch {
      return [];
    }
  }

  /** Ping impression telemetry */
  static async recordImpression(bannerId: string): Promise<void> {
    try {
      await ApiService.post(`/banners/${bannerId}/impression`, {});
    } catch {
      // Ignore background analytics errors
    }
  }

  /** Ping click telemetry */
  static async recordClick(bannerId: string): Promise<void> {
    try {
      await ApiService.post(`/banners/${bannerId}/click`, {});
    } catch {
      // Ignore background analytics errors
    }
  }
}

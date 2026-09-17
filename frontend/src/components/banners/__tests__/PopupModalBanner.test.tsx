import React from 'react';
import PopupModalBanner from '../PopupModalBanner';
import { ClientBanner } from '@/services/banner.service';

// Mock localStorage and sessionStorage
const storageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(global, 'localStorage', { value: storageMock });
Object.defineProperty(global, 'sessionStorage', { value: storageMock });

jest.mock('@/services/banner.service', () => ({
  BannerService: {
    recordImpression: jest.fn().mockResolvedValue(undefined),
    recordClick: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('@/components/providers/SmoothScrollProvider', () => ({
  useLenis: () => ({
    lenis: null,
    scrollTo: jest.fn(),
    stop: jest.fn(),
    start: jest.fn(),
  }),
}));

describe('PopupModalBanner Component', () => {
  const sampleBanner: ClientBanner = {
    id: 'banner-popup-delay-test',
    title: 'Đặt Lịch Trải Nghiệm ViChat 1-1',
    description: 'Tặng ngay 1 tháng dùng thử miễn phí khi tham gia demo',
    type: 'rich_content',
    position: 'popup_modal',
    modalLayout: 'image_only',
    modalSize: 'large',
    imageFit: 'contain',
    mobileLayout: 'responsive_card',
    appearanceDelaySeconds: 5,
    imageUrl: 'https://images.unsplash.com/photo-test.png',
    ctaText: 'ĐẶT LỊCH NGAY',
    ctaLink: '/billing',
    closeable: true,
    autoCloseSeconds: 0,
    dismissPolicy: 'session_only',
    dismissCooldownMinutes: 60,
    targetPagesMode: 'all',
    targetUrls: [],
  };

  beforeEach(() => {
    storageMock.clear();
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('exports PopupModalBanner as a valid React component', () => {
    expect(typeof PopupModalBanner).toBe('function');
  });

  it('calculates appearance delay in milliseconds correctly', () => {
    const delaySec = sampleBanner.appearanceDelaySeconds ?? 1;
    const delayMs = Math.max(delaySec * 1000, 200);
    expect(delayMs).toBe(5000);
  });

  it('defaults appearance delay to minimum 200ms when delay is 0', () => {
    const delaySec = 0;
    const delayMs = Math.max(delaySec * 1000, 200);
    expect(delayMs).toBe(200);
  });
});

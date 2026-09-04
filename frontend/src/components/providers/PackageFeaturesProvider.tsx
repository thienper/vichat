'use client';

import { createContext, useCallback, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import {
  PackageFeaturesService,
  TenantFeaturesResponse,
  RegistryFeatureFE,
  isFeatureOn,
} from '@/services/package-features.service';

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PACKAGE FEATURES PROVIDER — React Context cho toàn bộ shop FE
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  - Mount 1 lần duy nhất trong dashboard layout
 *  - Fetch /tenant/me/features 1 lần → cache trong state
 *  - Expose `useFeatureFlag(key)` cho component con
 *  - Khi user đổi gói (vd. vừa mua), gọi `refresh()` để fetch lại
 *  - Khi không login hoặc load lỗi → trả về state mặc định (mọi flag = false)
 * ════════════════════════════════════════════════════════════════════════════
 */

import { UpgradeFeatureModal } from '@/components/common/UpgradeFeatureModal';

interface PackageFeaturesContextValue {
  loading: boolean;
  error: string | null;
  data: TenantFeaturesResponse | null;
  refresh: () => Promise<void>;
  /** Hook shortcut — kiểm tra feature có bật không. */
  isEnabled: (featureKey: string) => boolean;
  /** Lấy metadata của 1 feature từ registry (hoặc null nếu không tồn tại). */
  getFeature: (featureKey: string) => RegistryFeatureFE | null;
  /** Mở popup giới thiệu mở khóa tính năng nâng cao */
  openUpgradeModal: (featureKey?: string) => void;
  /** Đóng popup giới thiệu */
  closeUpgradeModal: () => void;
}

const PackageFeaturesContext = createContext<PackageFeaturesContextValue | null>(null);

const DEFAULT_RESPONSE: TenantFeaturesResponse = {
  registry: {
    quotas: [],
    features: [],
    quotaGroups: [],
    featureGroups: [],
  },
  package: {
    id: 0,
    name: 'Chưa đăng ký',
    slug: null,
    description: null,
    badge: 'none',
    priceMonthly: 0,
    discount6mPercent: 0,
    discount12mPercent: 0,
  },
  featureFlags: {},
  quotas: {},
};

export function PackageFeaturesProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<TenantFeaturesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [selectedFeatureKey, setSelectedFeatureKey] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await PackageFeaturesService.getMyFeatures();
      setData(res);
    } catch (err: unknown) {
      // KHÔNG toast ở đây — component sử dụng sẽ tự hiển thị fallback.
      // Chỉ log để debug.
      const msg = err instanceof Error ? err.message : 'Lỗi tải thông tin gói cước';
      console.warn('[PackageFeaturesProvider] fetch failed:', msg);
      setError(msg);
      // Set default để UI không crash — tất cả flag = false → sidebar sẽ
      // ẩn premium items và hiện banner "Nâng cấp".
      setData(DEFAULT_RESPONSE);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Build O(1) lookup map từ registry.features mỗi khi data đổi
  const featureByKey = useMemo(() => {
    const map = new Map<string, RegistryFeatureFE>();
    for (const f of data?.registry?.features ?? []) {
      map.set(f.key, f);
    }
    return map;
  }, [data]);

  const isEnabled = useCallback(
    (featureKey: string): boolean => {
      if (!data) return false;
      const def = featureByKey.get(featureKey);
      // Feature không có trong registry → fail-safe = true (legacy data).
      // Đây là hành vi cũ trước khi có provider; vẫn giữ để không vỡ code cũ.
      if (!def) {
        // Nếu flag tồn tại trong DB → tin tưởng giá trị thật
        return Boolean(data.featureFlags?.[featureKey]);
      }
      return isFeatureOn(def, data.featureFlags);
    },
    [data, featureByKey],
  );

  const getFeature = useCallback(
    (featureKey: string): RegistryFeatureFE | null => {
      return featureByKey.get(featureKey) ?? null;
    },
    [featureByKey],
  );

  const openUpgradeModal = useCallback((featureKey?: string) => {
    setSelectedFeatureKey(featureKey || null);
    setUpgradeModalOpen(true);
  }, []);

  const closeUpgradeModal = useCallback(() => {
    setUpgradeModalOpen(false);
  }, []);

  return (
    <PackageFeaturesContext.Provider
      value={{
        loading,
        error,
        data,
        refresh: fetchData,
        isEnabled,
        getFeature,
        openUpgradeModal,
        closeUpgradeModal,
      }}
    >
      {children}
      <UpgradeFeatureModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        feature={selectedFeatureKey ? getFeature(selectedFeatureKey) : null}
        currentPackageName={data?.package?.name || 'Free'}
      />
    </PackageFeaturesContext.Provider>
  );
}

/** Hook chính để component con truy cập context. */
export function usePackageFeatures(): PackageFeaturesContextValue {
  const ctx = useContext(PackageFeaturesContext);
  if (!ctx) {
    throw new Error('usePackageFeatures phải được dùng bên trong <PackageFeaturesProvider>');
  }
  return ctx;
}

/**
 * Hook ngắn gọn — chỉ trả về giá trị thô từ featureFlags (boolean hoặc string).
 * Dùng cho component muốn check nhanh:
 *
 *   const canUseAI = useFeatureFlag('ai');                    // boolean | null
 *   const antibanLevel = useFeatureFlag<string>('antiban');  // 'basic' | 'advanced' | null
 *
 * Để kiểm tra "có bật không" (true với level: 'basic'/'advanced', false với 'none'),
 * dùng `useFeatureEnabled('antiban')` bên dưới.
 */
export function useFeatureFlag<T extends boolean | string = boolean>(
  featureKey: string,
): T | null {
  const { data } = usePackageFeatures();
  if (!data) return null;
  const raw = data.featureFlags[featureKey];
  if (raw === undefined || raw === null) return null;
  return raw as T;
}

/**
 * Hook kiểm tra feature có bật không (level: 'none' = false, 'basic'/'advanced' = true).
 * Trả về boolean, không bao giờ null — phù hợp cho điều kiện if/show.
 */
export function useFeatureEnabled(featureKey: string): boolean {
  const { isEnabled, loading } = usePackageFeatures();
  // Khi đang loading, mặc định trả về false (ẩn) để tránh flash menu trước khi load xong.
  if (loading) return false;
  return isEnabled(featureKey);
}

/**
 * Hook mở nhanh popup giới thiệu nâng cấp tính năng
 */
export function useUpgradeModal() {
  const { openUpgradeModal, closeUpgradeModal } = usePackageFeatures();
  return { openUpgradeModal, closeUpgradeModal };
}
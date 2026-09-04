import { ApiService } from './api.service';

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PACKAGE FEATURES SERVICE — shop frontend
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Single endpoint trả về toàn bộ context FE cần để render UI theo gói cước:
 *    - registry: metadata (label/description/group) để render động
 *    - package: thông tin gói hiện tại
 *    - featureFlags: giá trị thật trong DB
 *    - quotas: giá trị số quota hiện tại
 *
 *  Cache theo session qua PackageFeaturesProvider (React Context).
 * ════════════════════════════════════════════════════════════════════════════
 */

export type QuotaGroup = 'platform' | 'staff' | 'ai' | 'automation' | 'integration';
export type FeatureGroup =
  | 'core'
  | 'messaging'
  | 'productivity'
  | 'team'
  | 'content'
  | 'growth'
  | 'analytics'
  | 'integration';

export interface RegistryQuotaFE {
  key: string;
  label: string;
  description: string;
  group: QuotaGroup;
  groupLabel: string;
  defaultValue: number;
  unlimitedValue: number;
  min: number;
  hint?: string;
}

export interface RegistryFeatureLevelFE {
  value: string;
  label: string;
  description?: string;
}

export interface RegistryFeatureFE {
  key: string;
  label: string;
  description: string;
  group: FeatureGroup;
  groupLabel: string;
  type: 'boolean' | 'level';
  defaultValue: boolean | string;
  levels?: RegistryFeatureLevelFE[];
  hint?: string;
  core?: boolean;
  menuPath?: string;
}

export interface TenantPackageInfo {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  badge: string;
  priceMonthly: number;
  discount6mPercent: number;
  discount12mPercent: number;
}

export interface TenantFeaturesResponse {
  registry: {
    quotas: RegistryQuotaFE[];
    features: RegistryFeatureFE[];
    quotaGroups: { key: QuotaGroup; label: string }[];
    featureGroups: { key: FeatureGroup; label: string }[];
  };
  package: TenantPackageInfo;
  featureFlags: Record<string, unknown>;
  quotas: Record<string, number>;
}

export const PackageFeaturesService = {
  /**
   * Lấy context gói cước hiện tại của tenant. Gọi 1 lần duy nhất khi mount
   * dashboard layout → cache trong React Context.
   */
  getMyFeatures: () => ApiService.get<TenantFeaturesResponse>('/tenant/me/features'),
};

/** Helper: kiểm tra feature có "bật" cho tenant hay không. */
export function isFeatureOn(
  def: RegistryFeatureFE,
  flags: Record<string, unknown>,
): boolean {
  const raw = flags?.[def.key];
  if (def.core) return true;
  if (raw === undefined || raw === null) return false;
  if (def.type === 'boolean') return Boolean(raw);
  // level: chỉ "bật" khi khác giá trị mặc định
  return String(raw) !== String(def.defaultValue);
}
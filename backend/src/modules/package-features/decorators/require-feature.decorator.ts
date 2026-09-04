import { SetMetadata, CustomDecorator } from '@nestjs/common';
import { QuotaColumnKey } from '../feature-registry';

export const REQUIRE_FEATURE_METADATA_KEY = 'package_features:require_feature';
export const REQUIRE_QUOTA_METADATA_KEY = 'package_features:require_quota';

export interface RequireQuotaOptions {
  key: QuotaColumnKey;
  additionalCount?: number;
}

/**
 * Decorator yêu cầu 1 tính năng cụ thể trong gói cước phải được BẬT.
 * Áp dụng được trên cả Controller Class hoặc từng Endpoint Method.
 *
 * @example
 *   @Post('campaigns')
 *   @RequireFeature('broadcast')
 *   createCampaign(...) { ... }
 */
export const RequireFeature = (featureKey: string): CustomDecorator<string> =>
  SetMetadata(REQUIRE_FEATURE_METADATA_KEY, [featureKey]);

/**
 * Decorator yêu cầu TẤT CẢ các tính năng trong danh sách phải được BẬT.
 *
 * @example
 *   @RequireFeatures(['ai', 'auto_reply'])
 */
export const RequireFeatures = (featureKeys: string[]): CustomDecorator<string> =>
  SetMetadata(REQUIRE_FEATURE_METADATA_KEY, featureKeys);

/**
 * Decorator yêu cầu kiểm tra hạn mức Quota còn trống trước khi thực hiện.
 *
 * @example
 *   @Post('channels/zalo')
 *   @RequireQuota('maxZaloAccounts')
 *   connectZalo(...) { ... }
 */
export const RequireQuota = (
  key: QuotaColumnKey,
  additionalCount = 1,
): CustomDecorator<string> =>
  SetMetadata(REQUIRE_QUOTA_METADATA_KEY, { key, additionalCount } as RequireQuotaOptions);

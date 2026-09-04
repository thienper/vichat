import { BadRequestException } from '@nestjs/common';
import { FEATURES, FeatureDefinition } from './feature-registry';

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  FEATURE FLAGS VALIDATOR — validate `Package.featureFlags` JSON shape theo
 *  registry đã khai báo.
 *
 *  Trước đây: `featureFlags?: Record<string, unknown>` accept mọi key → admin
 *  lỡ tay save `{ randomKey: true }` hoặc `{ antiban: 'foo' }` đều pass qua
 *  và persist vào DB → silent drift data.
 *
 *  Sau khi có validator này:
 *    - boolean feature → chỉ nhận `boolean` (`true`/`false`)
 *    - level feature   → chỉ nhận 1 trong các `def.levels[].value`
 *    - unknown key     → chỉ cho phép nếu nằm trong whitelist (legacy data)
 *      hoặc reject tùy `strict` mode.
 *
 *  Dùng cho cả create + update ở `admin-billing.service.ts`.
 * ════════════════════════════════════════════════════════════════════════════
 */

/**
 * Các flag key CŨ đã từng tồn tại trong DB nhưng backend không còn trong
 * registry. Cho phép admin save/passthrough để không phá legacy data, nhưng
 * không render trong UI (PackageFormModal đã có "Unknown keys" section).
 */
const LEGACY_FLAG_KEYS = new Set<string>([
  // 'order', 'inventory_sync', ... — bổ sung khi phát hiện key cũ còn trong DB.
  // Hiện tại chưa có — thêm khi cần.
]);

export interface FeatureFlagsValidationOptions {
  /**
   * `strict` (mặc định) → reject unknown keys.
   * `lenient` → chỉ validate các key nằm trong registry, bỏ qua các key khác
   *   (an toàn cho backward-compat khi đang migrate DB cũ).
   */
  mode?: 'strict' | 'lenient';
}

export interface ValidatedFeatureFlags {
  /** Keys đã pass validate — ghi vào DB. */
  flags: Record<string, unknown>;
  /** Keys không nằm trong registry + LEGACY_FLAG_KEYS (chỉ trả về khi lenient). */
  unknownKeys: string[];
}

/**
 * Validate `featureFlags` theo registry. Throw BadRequestException nếu có key
 * sai type hoặc unknown key (strict mode).
 */
export function validateFeatureFlags(
  input: Record<string, unknown> | null | undefined,
  opts: FeatureFlagsValidationOptions = {},
): ValidatedFeatureFlags {
  const mode = opts.mode ?? 'strict';
  const flags = input ?? {};
  const validated: Record<string, unknown> = {};
  const unknownKeys: string[] = [];

  for (const [key, value] of Object.entries(flags)) {
    const def: FeatureDefinition | undefined = FEATURE_BY_KEY_LOOKUP[key];

    // Key không có trong registry và không phải legacy → reject hoặc bỏ qua.
    if (!def) {
      if (LEGACY_FLAG_KEYS.has(key)) {
        validated[key] = value; // legacy: pass-through
        continue;
      }
      if (mode === 'strict') {
        throw new BadRequestException(
          `Feature flag "${key}" không tồn tại trong registry. ` +
            `Có thể bạn đang dùng key cũ đã bị xoá — kiểm tra feature-registry.ts.`,
        );
      }
      unknownKeys.push(key);
      validated[key] = value; // lenient: pass-through để admin dọn dần
      continue;
    }

    // Type check theo registry.
    if (def.type === 'boolean') {
      if (typeof value !== 'boolean') {
        throw new BadRequestException(
          `Feature flag "${key}" (${def.label}) yêu cầu giá trị boolean (true/false), nhận được: ${typeof value}`,
        );
      }
      validated[key] = value;
    } else {
      // type === 'level'
      const allowedValues = (def.levels ?? []).map((lv) => lv.value);
      if (typeof value !== 'string' || !allowedValues.includes(value)) {
        throw new BadRequestException(
          `Feature flag "${key}" (${def.label}) yêu cầu một trong các giá trị: ` +
            `[${allowedValues.join(', ')}], nhận được: ${JSON.stringify(value)}`,
        );
      }
      validated[key] = value;
    }
  }

  return { flags: validated, unknownKeys };
}

/**
 * Map lookup nhanh — build 1 lần lúc module load (registry là static const).
 */
const FEATURE_BY_KEY_LOOKUP: Record<string, FeatureDefinition> = Object.fromEntries(
  FEATURES.map((f) => [f.key, f]),
);

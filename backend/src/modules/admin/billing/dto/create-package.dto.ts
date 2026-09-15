import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export type PackageBadge = 'none' | 'recommended' | 'bestseller' | 'saver';

export const PACKAGE_BADGES: PackageBadge[] = ['none', 'recommended', 'bestseller', 'saver'];

/**
 * Dùng cho POST /admin/billing/packages. Mọi field có thể null trên wire đều
 * được khai báo @IsOptional — các field required vẫn được validate.
 *
 * Lưu ý: trong CSDL `slug` được unique, `featureFlags` là JSON. Service tự ép về
 * number/boolean trước khi ghi.
 */
export class CreatePackageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name: string;

  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'slug chỉ chứa chữ thường, số và dấu gạch ngang',
  })
  @MaxLength(40)
  slug: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsIn(PACKAGE_BADGES)
  @IsOptional()
  badge?: PackageBadge;

  @IsInt()
  @Min(0)
  priceMonthly: number;

  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount6mPercent?: number;

  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount12mPercent?: number;

  @IsInt()
  @Min(-1)
  maxZaloAccounts: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxFacebookAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxTelegramAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxTiktokAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  aiMonthlyQuota?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  trialDurationDays?: number;

  @IsInt()
  @Min(-1)
  maxStaff: number;

  /**
   * Map các feature flags mà admin bật/tắt cho gói. Service sẽ ép về Record<string, unknown>.
   * Ví dụ: { ai: true, broadcast: true, crm: true, analytics: true, inventory: true }
   */
  @IsOptional()
  featureFlags?: Record<string, unknown>;
}

/**
 * Dùng cho PATCH /admin/billing/packages/:id. Tất cả field đều optional ở cấp
 * validator (admin chỉ gửi field muốn đổi) — service vẫn apply partial update
 * với pattern `...(data.X !== undefined ? { X: data.X } : {})`.
 *
 * Không dùng `@nestjs/mapped-types` PartialType vì package đó chưa có trong
 * project; duplicate fields ở đây là chi phí chấp nhận được để tránh thêm dep.
 */
export class UpdatePackageDto {
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'slug chỉ chứa chữ thường, số và dấu gạch ngang',
  })
  @MaxLength(40)
  slug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsIn(PACKAGE_BADGES)
  @IsOptional()
  badge?: PackageBadge;

  @IsInt()
  @Min(0)
  @IsOptional()
  priceMonthly?: number;

  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount6mPercent?: number;

  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount12mPercent?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxZaloAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxFacebookAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxTelegramAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxTiktokAccounts?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  aiMonthlyQuota?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  trialDurationDays?: number;

  @IsInt()
  @Min(-1)
  @IsOptional()
  maxStaff?: number;

  @IsOptional()
  featureFlags?: Record<string, unknown>;
}

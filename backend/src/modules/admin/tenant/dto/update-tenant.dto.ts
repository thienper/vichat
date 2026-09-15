import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // ── Forced Package Fields ──
  @IsOptional()
  @IsString()
  forcedType?: string | null; // 'free' | 'trial' | 'pro' | 'enterprise' | 'none'

  @IsOptional()
  @IsInt()
  forcedPackageId?: number | null;

  @IsOptional()
  @IsString()
  forcedUntil?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  forcedDays?: number | null;

  @IsOptional()
  @IsString()
  forcedReason?: string | null;
}

export class ChangeTenantPackageDto {
  @IsOptional()
  @IsInt()
  packageId?: number;

  @IsOptional()
  @IsString()
  paidUntil?: string;

  @IsOptional()
  @IsString()
  trialEndsAt?: string;

  // ── Forced Package Fields ──
  @IsOptional()
  @IsString()
  forcedType?: string | null;

  @IsOptional()
  @IsInt()
  forcedPackageId?: number | null;

  @IsOptional()
  @IsString()
  forcedUntil?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  forcedDays?: number | null;

  @IsOptional()
  @IsString()
  forcedReason?: string | null;
}

export class ExtendSubscriptionDto {
  @IsOptional()
  months?: number = 1;
}

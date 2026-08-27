import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ChangeTenantPackageDto {
  @IsOptional()
  packageId?: number;

  @IsOptional()
  @IsString()
  paidUntil?: string;

  @IsOptional()
  @IsString()
  trialEndsAt?: string;
}

export class ExtendSubscriptionDto {
  @IsOptional()
  months?: number = 1;
}

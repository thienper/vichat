import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';

export enum BannerPosition {
  DASHBOARD_TOP = 'dashboard_top',
  LOGIN = 'login',
  LANDING = 'landing',
  POPUP = 'popup',
}

export enum BannerAudience {
  ALL = 'all',
  FREE_ONLY = 'free_only',
  PRO_ONLY = 'pro_only',
  ENTERPRISE_ONLY = 'enterprise_only',
  SPECIFIC_TENANTS = 'specific_tenants',
}

export class CreateBannerDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề banner không được để trống' })
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsNotEmpty({ message: 'Ảnh banner (imageUrl) không được để trống' })
  imageUrl: string;

  @IsOptional()
  @IsString()
  linkUrl?: string;

  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition = BannerPosition.DASHBOARD_TOP;

  @IsOptional()
  @IsEnum(BannerAudience)
  targetAudience?: BannerAudience = BannerAudience.ALL;

  @IsOptional()
  targetTenantIds?: string[] = [];

  @IsOptional()
  @IsInt()
  priority?: number = 0;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

export class UpdateBannerDto extends CreateBannerDto {}

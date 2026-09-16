import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
} from 'class-validator';

export enum BannerPosition {
  TOP_HEADER = 'top_header',
  POPUP_MODAL = 'popup_modal',
  DASHBOARD_INLINE = 'dashboard_inline',
  LOGIN = 'login',
  LANDING = 'landing',
  // Backward compatibility alias
  DASHBOARD_TOP = 'dashboard_top',
  POPUP = 'popup',
}

export enum BannerType {
  IMAGE_GIF = 'image_gif',
  RUNNING_TEXT = 'running_text',
  RICH_CONTENT = 'rich_content',
  IMAGE_SLIDER = 'image_slider',
}

export enum BannerAudience {
  ALL = 'all',
  FREE_ONLY = 'free_only',
  PRO_ONLY = 'pro_only',
  ENTERPRISE_ONLY = 'enterprise_only',
  SPECIFIC_TENANTS = 'specific_tenants',
}

export enum BannerDismissPolicy {
  ALWAYS_RELOAD = 'always_reload', // Mỗi lần load lại trang đều hiển thị lại
  SESSION_ONLY = 'session_only',   // Ẩn trong phiên làm việc hiện tại
  TIME_INTERVAL = 'time_interval', // Hiển thị lại sau một khoảng thời gian (cooldown)
  NEVER_AGAIN = 'never_again',     // Không bao giờ hiển thị lại sau khi đã tắt
}

export enum BannerTargetPagesMode {
  ALL = 'all',                     // Tất cả các trang
  LANDING_ONLY = 'landing_only',   // Chỉ hiển thị ở Landing Page (/)
  DASHBOARD_ALL = 'dashboard_all', // Tất cả các trang thuộc Dashboard (/dashboard/*)
  AUTH_PAGES = 'auth_pages',       // Trang đăng nhập / đăng ký (/login, /register)
  SPECIFIC_URLS = 'specific_urls', // Các đường dẫn cụ thể
}

export class CreateBannerDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề banner không được để trống' })
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(BannerType)
  type?: BannerType = BannerType.IMAGE_GIF;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  fallbackImageUrl?: string;

  @IsOptional()
  sliderImages?: Array<{
    imageUrl: string;
    title?: string;
    description?: string;
    linkUrl?: string;
    ctaText?: string;
  }>;

  @IsOptional()
  @IsInt()
  sliderInterval?: number = 4;

  @IsOptional()
  @IsString()
  marqueeText?: string;

  @IsOptional()
  @IsInt()
  marqueeSpeed?: number = 25;

  @IsOptional()
  @IsString()
  backgroundColor?: string = '#1E1B4B';

  @IsOptional()
  @IsString()
  textColor?: string = '#FFFFFF';

  @IsOptional()
  @IsString()
  ctaText?: string;

  @IsOptional()
  @IsString()
  ctaLink?: string;

  @IsOptional()
  @IsString()
  linkUrl?: string;

  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition = BannerPosition.DASHBOARD_INLINE;

  @IsOptional()
  @IsEnum(BannerAudience)
  targetAudience?: BannerAudience = BannerAudience.ALL;

  @IsOptional()
  @IsArray()
  targetTenantIds?: string[] = [];

  @IsOptional()
  @IsInt()
  priority?: number = 0;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsBoolean()
  closeable?: boolean = true;

  @IsOptional()
  @IsInt()
  autoCloseSeconds?: number = 0;

  @IsOptional()
  @IsInt()
  appearanceDelaySeconds?: number = 1;

  @IsOptional()
  @IsEnum(BannerDismissPolicy)
  dismissPolicy?: BannerDismissPolicy = BannerDismissPolicy.ALWAYS_RELOAD;

  @IsOptional()
  @IsInt()
  dismissCooldownMinutes?: number = 1440;

  @IsOptional()
  @IsEnum(BannerTargetPagesMode)
  targetPagesMode?: BannerTargetPagesMode = BannerTargetPagesMode.ALL;

  @IsOptional()
  @IsArray()
  targetUrls?: string[] = [];

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  displayTimeRange?: string;

  @IsOptional()
  @IsArray()
  daysOfWeek?: number[] = [0, 1, 2, 3, 4, 5, 6];

  @IsOptional()
  @IsString()
  modalLayout?: string = 'standard_card'; // standard_card, image_only, split_horizontal, bottom_sheet

  @IsOptional()
  @IsString()
  modalSize?: string = 'standard'; // compact, standard, large, wide

  @IsOptional()
  @IsString()
  imageFit?: string = 'contain'; // contain, cover

  @IsOptional()
  @IsString()
  mobileLayout?: string = 'responsive_card'; // responsive_card, bottom_sheet
}

export class UpdateBannerDto extends CreateBannerDto {}


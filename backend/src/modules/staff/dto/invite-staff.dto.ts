import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

/**
 * Admin/Manager mời nhân viên qua email.
 * Hệ thống tạo user với isActive=false + activationToken, gửi email link kích hoạt.
 * Nhân viên click link → tự đặt password → active.
 */
export class InviteStaffDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsIn(['manager', 'staff'])
  role!: 'manager' | 'staff';

  @IsOptional()
  @IsString()
  displayName?: string;

  /** Optional — cấp quyền channel ngay khi user kích hoạt. Truyền [] hoặc bỏ qua = không cấp. */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  channelIds?: string[];
}

/**
 * Body khi nhân viên kích hoạt tài khoản từ link email.
 * `username` optional — nếu bỏ qua hệ thống tự sinh từ email.
 * `password` bắt buộc.
 */
export class ActivateStaffDto {
  @IsString()
  token!: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password!: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  username?: string;
}

/** Response khi GET /staff/activate-info?token=... */
export class ActivationInfoDto {
  email!: string;
  displayName!: string | null;
  role!: 'manager' | 'staff';
  tenantName!: string;
  expiresAt!: string;
  /** True nếu user đã có username (sinh sẵn từ lúc invite) — FE hiển thị readonly. */
  hasPreassignedUsername!: boolean;
  suggestedUsername!: string;
}
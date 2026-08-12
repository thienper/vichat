import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

/**
 * Body khi cập nhật thông tin nhân viên.
 * Tất cả các trường đều optional — service chỉ áp dụng những trường được gửi lên.
 */
export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  displayName?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email?: string;

  @IsOptional()
  @Matches(/^[0-9+\-\s]{8,15}$/, { message: 'Số điện thoại không hợp lệ' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Avatar URL không hợp lệ' },
  )
  avatarUrl?: string;

  @IsOptional()
  @IsIn(['manager', 'staff'], {
    message: 'Chỉ được chuyển sang manager hoặc staff',
  })
  role?: 'manager' | 'staff';
}

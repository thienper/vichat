import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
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

  /**
   * P1 (Giao việc — auto-assignment): số hội thoại đang mở tối đa được tự động
   * gán cùng lúc. Truyền `null` để bỏ giới hạn (mặc định). Không gửi field này
   * = giữ nguyên giá trị hiện tại.
   */
  @IsOptional()
  @IsInt({ message: 'Giới hạn hội thoại phải là số nguyên' })
  @Min(1, { message: 'Giới hạn hội thoại phải lớn hơn 0' })
  @Max(1000, { message: 'Giới hạn hội thoại tối đa 1000' })
  maxConcurrentConversations?: number | null;
}

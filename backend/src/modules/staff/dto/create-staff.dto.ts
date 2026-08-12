import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * Body khi tạo mới nhân viên bởi OrgAdmin / Manager.
 * - Manager chỉ được tạo role = 'staff' (enforce trong service).
 * - OrgAdmin có thể tạo 'manager' hoặc 'staff'.
 */
export class CreateStaffDto {
  @IsString()
  @MinLength(3, { message: 'Username tối thiểu 3 ký tự' })
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'Username chỉ gồm chữ, số, dấu chấm, gạch dưới, gạch ngang',
  })
  username!: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  @MaxLength(72) // bcrypt cap
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  displayName?: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsOptional()
  @Matches(/^[0-9+\-\s]{8,15}$/, { message: 'Số điện thoại không hợp lệ' })
  phone?: string;

  @IsIn(['manager', 'staff'], {
    message: 'Role phải là manager hoặc staff',
  })
  role!: 'manager' | 'staff';

  /** Optional — cấp quyền channel ngay khi tạo. Truyền [] hoặc bỏ qua = không cấp. */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  channelIds?: string[];
}

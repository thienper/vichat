import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Body reset password bởi OrgAdmin / Manager.
 * - newPassword bắt buộc (admin đặt).
 * - generateOnly = true: server tự sinh mật khẩu ngẫu nhiên và trả về 1 lần duy nhất.
 */
export class ResetPasswordDto {
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  @MaxLength(72)
  newPassword?: string;

  @IsOptional()
  generateOnly?: boolean;
}

import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu hiện tại để xác thực' })
  currentPassword!: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: string }) => value.trim())
  @IsNotEmpty({ message: 'Tên hiển thị không được để trống' })
  @MaxLength(120, { message: 'Tên hiển thị tối đa 120 ký tự' })
  displayName?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: string }) => value.trim())
  @Matches(/^[0-9+\-\s]{8,15}$/, { message: 'Số điện thoại không hợp lệ' })
  phone?: string;
}

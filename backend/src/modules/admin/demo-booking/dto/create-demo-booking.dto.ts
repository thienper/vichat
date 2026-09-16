import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateDemoBookingDto {
  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: 'Số điện thoại không được để trống' })
  @Matches(/^(0|\+84)[0-9]{9,10}$/, {
    message: 'Số điện thoại không đúng định dạng Việt Nam (VD: 0912345678 hoặc +84912345678)',
  })
  phone: string;

  @IsEmail({}, { message: 'Địa chỉ Email không hợp lệ' })
  @IsNotEmpty({ message: 'Email không được để trống' })
  email: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  businessScale?: string; // small (< 5 nv), sme (5-20 nv), enterprise (> 20 nv)

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  source?: string; // landing_banner, landing_hero, popup_demo, etc.

  @IsOptional()
  @IsString()
  bannerId?: string;
}

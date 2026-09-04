import { IsString, IsNotEmpty, IsOptional, IsIn, MinLength, MaxLength } from 'class-validator';

export class CreateTicketDto {
  @IsNotEmpty({ message: 'Tiêu đề ticket không được để trống' })
  @IsString()
  @MinLength(5, { message: 'Tiêu đề phải có ít nhất 5 ký tự' })
  @MaxLength(200, { message: 'Tiêu đề không được vượt quá 200 ký tự' })
  subject: string;

  @IsNotEmpty({ message: 'Mô tả chi tiết không được để trống' })
  @IsString()
  @MinLength(10, { message: 'Nội dung mô tả phải có ít nhất 10 ký tự' })
  description: string;

  @IsOptional()
  @IsString()
  @IsIn(['general', 'billing', 'bug', 'feature_request', 'security'], {
    message: 'Danh mục không hợp lệ (chấp nhận: general, billing, bug, feature_request, security)',
  })
  category?: string = 'general';

  @IsOptional()
  @IsString()
  @IsIn(['low', 'medium', 'high', 'critical'], {
    message: 'Mức độ ưu tiên không hợp lệ (chấp nhận: low, medium, high, critical)',
  })
  priority?: string = 'medium';
}

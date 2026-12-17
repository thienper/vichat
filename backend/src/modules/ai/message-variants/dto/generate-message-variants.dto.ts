import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class GenerateMessageVariantsDto {
  /** Tin nhắn gốc cần sinh biến thể (giữ nguyên {ten}, {phone}, link, mã voucher...) */
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  baseContent: string;

  /** Số biến thể cần tạo */
  @IsInt()
  @Min(2)
  @Max(20)
  count: number;

  /** Ngữ cảnh gửi — dùng làm gợi ý giọng văn cho AI */
  @IsIn(['broadcast', 'follow_up', 'birthday'])
  @IsOptional()
  context?: 'broadcast' | 'follow_up' | 'birthday';
}

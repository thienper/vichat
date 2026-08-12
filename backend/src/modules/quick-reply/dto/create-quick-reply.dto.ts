import {
  IsString,
  IsIn,
  IsOptional,
  IsArray,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateQuickReplyDto {
  /**
   * Shortcut keyword, e.g. "/chao". A leading "/" is auto-added by the service if missing.
   */
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  shortcut: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content: string;

  /**
   * "shop"  — toàn bộ nhân viên trong tenant đều dùng được
   * "personal" — chỉ người tạo dùng
   */
  @IsOptional()
  @IsIn(['shop', 'personal'])
  scope?: string;

  /**
   * Danh sách channelId muốn áp dụng. [] = tất cả kênh.
   */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channelIds?: string[];
}

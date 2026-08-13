import { IsString, IsOptional, IsInt, IsArray, MaxLength, Matches, MinLength } from 'class-validator';

export class UpdateTagDto {
  @IsOptional()
  @IsString({ message: 'Tên nhãn phải là chuỗi' })
  @MinLength(1, { message: 'Tên nhãn không được để trống' })
  @MaxLength(64, { message: 'Tên nhãn không được vượt quá 64 ký tự' })
  name?: string;

  @IsOptional()
  @Matches(/^#([A-Fa-f0-9]{6})$/, { message: 'color phải là hex hợp lệ (vd: #086AD8)' })
  color?: string;

  @IsOptional()
  @IsInt()
  groupId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  icon?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  /**
   * Channel scope. [] = hiện ở mọi kênh (global).
   * Mỗi phần tử là Channel.id (UUID).
   * Nếu truyền mảng mới sẽ ghi đè hoàn toàn scope cũ.
   */
  @IsOptional()
  @IsArray()
  @IsString({ each: true, message: 'Mỗi channelId phải là chuỗi' })
  channelIds?: string[];
}
import { IsString, IsOptional, IsInt, IsArray, MinLength, MaxLength, Matches } from 'class-validator';

export class CreateTagDto {
  @IsString({ message: 'Tên nhãn phải là chuỗi' })
  @MinLength(1, { message: 'Tên nhãn không được để trống' })
  @MaxLength(64, { message: 'Tên nhãn không được vượt quá 64 ký tự' })
  name: string;

  /**
   * Hex color `#RRGGBB`. Optional — service sẽ auto-assign nếu không truyền.
   */
  @IsOptional()
  @Matches(/^#([A-Fa-f0-9]{6})$/, { message: 'color phải là hex hợp lệ (vd: #086AD8)' })
  color?: string;

  @IsOptional()
  @IsInt()
  groupId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  /**
   * Channel scope. [] hoặc undefined = hiện ở mọi kênh (global).
   * Mỗi phần tử là Channel.id (UUID).
   */
  @IsOptional()
  @IsArray()
  @IsString({ each: true, message: 'Mỗi channelId phải là chuỗi' })
  channelIds?: string[];
}
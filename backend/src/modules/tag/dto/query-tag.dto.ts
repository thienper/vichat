import { IsOptional, IsString, IsInt, Min, IsBooleanString } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryTagDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupId?: number;

  /**
   * "true" = chỉ hiển thị tag chưa archive (mặc định)
   * "false" = hiển thị cả tag đã archive
   * "only" = chỉ hiển thị tag đã archive
   */
  @IsOptional()
  @IsBooleanString()
  archived?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 100;

  /**
   * Filter theo channel: chỉ trả về tag global (channelIds = [])
   * HOẶC tag có chứa channelId này trong channelIds.
   * Nếu không truyền → trả về tất cả tag của tenant.
   */
  @IsOptional()
  @IsString()
  channelId?: string;
}
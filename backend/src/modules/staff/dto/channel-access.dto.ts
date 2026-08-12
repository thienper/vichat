import { ArrayUnique, IsArray, IsString } from 'class-validator';

/**
 * Body khi admin cập nhật quyền truy cập channel cho 1 staff/manager.
 * `channelIds` là danh sách đầy đủ (replace-all), truyền [] để thu hồi toàn bộ.
 */
export class SetChannelAccessDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  channelIds!: string[];
}

/** Thông tin tóm tắt của 1 channel — dùng cho response. */
export class ChannelSummaryDto {
  id!: string;
  tenantId!: string;
  platform!: string;
  name!: string;
  avatarUrl!: string | null;
  isConnected!: boolean;
}
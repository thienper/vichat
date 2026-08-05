import { IsString, IsBoolean, IsOptional, IsDate } from 'class-validator';

export class ChannelResponseDto {
  @IsString()
  id: string;

  @IsString()
  tenantId: string;

  @IsString()
  platform: string; // zalo, telegram, facebook

  @IsString()
  name: string;

  @IsString()
  uid: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string | null;

  @IsBoolean()
  isConnected: boolean; // Session status (true = connected, false = logged out/expired)

  @IsBoolean()
  receiveMessages: boolean; // Software setting (true = Mở nhận tin, false = Tắt nhận tin)

  @IsBoolean()
  receiveGroupMessages: boolean; // Software setting (true = Mở nhận tin nhóm, false = Tắt nhận tin nhóm)

  @IsBoolean()
  aiEnabled: boolean;

  @IsOptional()
  @IsString()
  aiLevel?: string | null;

  @IsDate()
  createdAt: Date;

  @IsDate()
  updatedAt: Date;
}

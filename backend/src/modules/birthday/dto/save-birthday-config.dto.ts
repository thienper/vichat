import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SaveBirthdayConfigDto {
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsString()
  @IsNotEmpty()
  messageTemplate: string;

  @IsString()
  @IsOptional()
  sendHour?: string = '08:00';

  @IsInt()
  @IsOptional()
  minBirthYear?: number;

  @IsInt()
  @IsOptional()
  maxBirthYear?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  channelIds?: string[] = [];
}

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class SaveBirthdayConfigDto {
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsString()
  @IsNotEmpty()
  messageTemplate: string;

  /** Biến thể AI chống spam — mỗi khách nhận 1 biến thể (xoay vòng). Rỗng = gửi messageTemplate. */
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(4000, { each: true })
  @IsOptional()
  messageVariants?: string[];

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

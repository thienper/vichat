import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class AudienceFilterDto {
  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  tagIds?: number[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  groupIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  customerIds?: string[];

  @IsString()
  @IsOptional()
  gender?: string; // all | male | female | other
}

export class CreateCampaignDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  type?: string = 'text'; // text | image | mixed

  @IsString()
  @IsOptional()
  platform?: string = 'all'; // zalo | facebook | telegram | all

  @IsString()
  @IsOptional()
  channelId?: string; // null = all

  @IsString()
  @IsOptional()
  audienceType?: string = 'all'; // all | tag | group | custom

  @IsOptional()
  audienceFilter?: AudienceFilterDto;

  @IsString()
  @IsOptional()
  messageContent?: string;

  /** Biến thể AI chống spam — mỗi người nhận 1 biến thể (xoay vòng). Rỗng = gửi messageContent. */
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(4000, { each: true })
  @IsOptional()
  messageVariants?: string[];

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @IsBoolean()
  @IsOptional()
  isImmediate?: boolean = false;

  @IsInt()
  @Min(1)
  @IsOptional()
  intervalSeconds?: number = 3;
}

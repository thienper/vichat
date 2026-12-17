import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { AudienceFilterDto } from './create-campaign.dto';

export class UpdateCampaignDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  platform?: string;

  @IsString()
  @IsOptional()
  channelId?: string;

  @IsString()
  @IsOptional()
  audienceType?: string;

  @IsOptional()
  audienceFilter?: AudienceFilterDto;

  @IsString()
  @IsOptional()
  messageContent?: string;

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
  isImmediate?: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  intervalSeconds?: number;
}

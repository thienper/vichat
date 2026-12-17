import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FollowUpStepDto {
  @IsInt()
  @Min(1)
  stepNumber: number;

  @IsInt()
  @Min(1)
  delayHours: number;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  /** Biến thể AI chống spam của nội dung bước này. Rỗng = gửi `content`. */
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(4000, { each: true })
  @IsOptional()
  variants?: string[];
}

export class CreateFollowUpRuleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  condition?: string = 'no_reply'; // no_reply | no_inbound | custom

  @IsInt()
  @Min(1)
  @IsOptional()
  delayHours?: number = 24;

  @IsInt()
  @Min(1)
  @IsOptional()
  maxTimes?: number = 1;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FollowUpStepDto)
  @IsOptional()
  steps?: FollowUpStepDto[];

  @IsString()
  @IsOptional()
  messageTemplate?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  channelIds?: string[] = [];

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  excludeTagIds?: number[] = [];

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean = true;
}

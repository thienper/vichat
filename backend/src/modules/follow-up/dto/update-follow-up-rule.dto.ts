import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FollowUpStepDto } from './create-follow-up-rule.dto';

export class UpdateFollowUpRuleDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  condition?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  delayHours?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  maxTimes?: number;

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
  channelIds?: string[];

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  excludeTagIds?: number[];

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;
}

import {
  IsBoolean,
  IsString,
  IsOptional,
  IsNumber,
  IsIn,
  IsArray,
  Min,
  Max,
} from 'class-validator';

export class UpdateAiConfigDto {
  @IsOptional()
  @IsBoolean()
  masterEnabled?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['gemini', 'openai', 'claude'])
  provider?: 'gemini' | 'openai' | 'claude';

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(100)
  contextMessageCount?: number;

  @IsOptional()
  @IsString()
  @IsIn(['L1', 'L2'])
  autoReplyLevel?: 'L1' | 'L2';

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(30)
  typingDelayMinSeconds?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(60)
  typingDelayMaxSeconds?: number;

  @IsOptional()
  @IsBoolean()
  handoverOnComplaint?: boolean;

  @IsOptional()
  @IsBoolean()
  productSearchEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  maxProductResults?: number;

  @IsOptional()
  @IsBoolean()
  prioritizeFeatured?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedCategories?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excludedPipelineStages?: string[];

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  excludedTags?: number[];

  @IsOptional()
  @IsBoolean()
  autoKbEnabled?: boolean;

  @IsOptional()
  @IsString()
  cronHour?: string;

  @IsOptional()
  @IsNumber()
  costCapPerDay?: number;

  @IsOptional()
  @IsNumber()
  minMessagesPerConv?: number;

  @IsOptional()
  @IsNumber()
  lookbackHours?: number;
}

import {
  IsBoolean,
  IsString,
  IsOptional,
  IsNumber,
  IsIn,
  Matches,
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
  @IsIn(['gemini', 'openai', 'claude', 'deepseek'])
  provider?: 'gemini' | 'openai' | 'claude' | 'deepseek';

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
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'cronHour phải có dạng HH:mm (00:00 - 23:59)' })
  cronHour?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  costCapPerDay?: number;

  @IsOptional()
  @IsNumber()
  @Min(2)
  @Max(200)
  minMessagesPerConv?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(30)
  messageDebounceSeconds?: number;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(300)
  aiCooldownSeconds?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(500)
  aiMaxPerHourPerChannel?: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(5000)
  aiMaxPerDayPerTenant?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(168)
  lookbackHours?: number;
}

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const TIME_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class BusinessHoursDayDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @IsString()
  @Matches(TIME_HHMM, { message: 'start phải theo định dạng HH:mm (24h)' })
  start!: string;

  @IsString()
  @Matches(TIME_HHMM, { message: 'end phải theo định dạng HH:mm (24h)' })
  end!: string;
}

export class HolidayRuleDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @MaxLength(120)
  name!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate phải có dạng YYYY-MM-DD' })
  startDate!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate phải có dạng YYYY-MM-DD' })
  endDate!: string;

  @IsOptional()
  @IsBoolean()
  isAnnualRecurring?: boolean;
}

export class CompensatoryWorkDayDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date phải có dạng YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;

  @IsString()
  @Matches(TIME_HHMM, { message: 'start phải theo định dạng HH:mm (24h)' })
  start!: string;

  @IsString()
  @Matches(TIME_HHMM, { message: 'end phải theo định dạng HH:mm (24h)' })
  end!: string;
}

export class UpdateBusinessHoursDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BusinessHoursDayDto)
  schedule?: BusinessHoursDayDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HolidayRuleDto)
  holidays?: HolidayRuleDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompensatoryWorkDayDto)
  compensatoryDays?: CompensatoryWorkDayDto[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  autoReplyMessage?: string;
}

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
  @IsString()
  @MaxLength(1000)
  autoReplyMessage?: string;
}

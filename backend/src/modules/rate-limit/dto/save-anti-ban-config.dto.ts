import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class SaveAntiBanConfigDto {
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsBoolean()
  @IsOptional()
  workHoursEnabled?: boolean;

  @IsString()
  @IsOptional()
  workHoursFrom?: string;

  @IsString()
  @IsOptional()
  workHoursTo?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  dailyCapOut?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  minIntervalSec?: number;

  /** Giãn cách NGẪU NHIÊN giữa 2 tin: bốc trong [minIntervalSec, maxIntervalSec] */
  @IsInt()
  @Min(1)
  @IsOptional()
  maxIntervalSec?: number;
}

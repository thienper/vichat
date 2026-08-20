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

  @IsInt()
  @Min(0)
  @IsOptional()
  warmUpDays?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  warmUpCapDays1to7?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  warmUpCapDays8to40?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  burstMaxMessages?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  burstSec?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  duplicateMaxCustomers?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  duplicateSec?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  phoneLookupMaxPer10Min?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  bannerBurstRed?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  bannerCapPercentRed?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  bannerCapPercentYellow?: number;
}

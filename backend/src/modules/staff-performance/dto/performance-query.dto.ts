import { IsIn, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export const PERFORMANCE_PRESETS = ['today', '7d', 'month', 'custom'] as const;
export type PerformancePreset = (typeof PERFORMANCE_PRESETS)[number];

/** Query chung cho các endpoint theo dõi hiệu suất nhân viên. */
export class PerformanceQueryDto {
  @IsOptional()
  @IsIn(PERFORMANCE_PRESETS as unknown as string[])
  preset?: PerformancePreset;

  /** YYYY-MM-DD (giờ Việt Nam) — bắt buộc khi preset = custom */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate phải có dạng YYYY-MM-DD' })
  startDate?: string;

  /** YYYY-MM-DD (giờ Việt Nam, bao gồm cả ngày này) — bắt buộc khi preset = custom */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate phải có dạng YYYY-MM-DD' })
  endDate?: string;
}

export class StaffIdParamDto {
  @IsString()
  @IsNotEmpty()
  staffId!: string;
}

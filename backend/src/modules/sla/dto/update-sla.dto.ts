import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class UpdateSlaDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Ngưỡng SLA phải lớn hơn 0 phút' })
  @Max(1440, { message: 'Ngưỡng SLA tối đa 1440 phút (24 giờ)' })
  firstResponseMinutes?: number;
}

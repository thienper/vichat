import { IsOptional, IsString, IsIn } from 'class-validator';

export const BILLING_STATS_PERIODS = [
  'all',
  'today',
  'yesterday',
  '7_days',
  '30_days',
  'this_month',
  'last_month',
  'custom',
] as const;

export type BillingStatsPeriod = (typeof BILLING_STATS_PERIODS)[number];

export class QueryBillingStatsDto {
  @IsOptional()
  @IsIn(BILLING_STATS_PERIODS, {
    message: 'Kỳ thống kê không hợp lệ (all, today, yesterday, 7_days, 30_days, this_month, last_month, custom)',
  })
  period?: BillingStatsPeriod;

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;
}

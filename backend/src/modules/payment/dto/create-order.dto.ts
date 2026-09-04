import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Chu kỳ thanh toán mà tenant mua. Map sang số tháng và áp discount tương ứng
 * của gói (discount6mPercent / discount12mPercent). Mặc định `monthly` để
 * không phá vỡ tương thích ngược với client cũ chỉ gửi `months`.
 */
export enum BillingCycle {
  MONTHLY = 'monthly', // 1 tháng, không discount
  QUARTERLY = 'quarterly', // 3 tháng, không discount tier (giữ cho future)
  HALF_YEARLY = 'half-yearly', // 6 tháng, áp discount6mPercent
  YEARLY = 'yearly', // 12 tháng, áp discount12mPercent
}

export const BILLING_CYCLE_MONTHS: Record<BillingCycle, number> = {
  [BillingCycle.MONTHLY]: 1,
  [BillingCycle.QUARTERLY]: 3,
  [BillingCycle.HALF_YEARLY]: 6,
  [BillingCycle.YEARLY]: 12,
};

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  packageId: number;

  /**
   * Số tháng mua trước đó (1-3). Vẫn nhận để tương thích ngược với FE cũ.
   * Nếu cả `months` và `billingCycle` đều có → `billingCycle` thắng.
   */
  @IsInt()
  @Min(1)
  @Max(3)
  @IsOptional()
  months?: number = 1;

  @IsEnum(BillingCycle)
  @IsOptional()
  billingCycle?: BillingCycle;

  @IsString()
  @IsOptional()
  type?: string = 'new'; // new, renew, upgrade
}

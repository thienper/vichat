import { IsEnum, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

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

/** Các thời hạn được phép mua (tháng). 6 & 12 áp discount6mPercent / discount12mPercent. */
export const ALLOWED_ORDER_MONTHS = [1, 2, 3, 6, 12] as const;

/** Phần trăm giảm giá theo số tháng — nguồn sự thật duy nhất cho tính giá. */
export function resolveDiscountPercent(
  months: number,
  pkg: { discount6mPercent?: number | null; discount12mPercent?: number | null },
): number {
  const raw =
    months >= 12 ? pkg.discount12mPercent : months >= 6 ? pkg.discount6mPercent : 0;
  return Math.min(100, Math.max(0, raw ?? 0));
}

export function computeOrderAmount(
  priceMonthly: number,
  months: number,
  discountPercent: number,
): number {
  const gross = priceMonthly * months;
  return discountPercent > 0 ? Math.round(gross * (1 - discountPercent / 100)) : gross;
}

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  packageId: number;

  /**
   * Số tháng mua: 1, 2, 3, 6 hoặc 12. Backend tự tính giá & discount từ gói.
   * Nếu cả `months` và `billingCycle` đều có → `billingCycle` thắng.
   */
  @IsInt()
  @IsIn([...ALLOWED_ORDER_MONTHS])
  @IsOptional()
  months?: number = 1;

  @IsEnum(BillingCycle)
  @IsOptional()
  billingCycle?: BillingCycle;

  @IsString()
  @IsOptional()
  type?: string = 'new'; // new, renew, upgrade
}

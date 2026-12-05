/** Các thời hạn được phép mua (tháng) — khớp ALLOWED_ORDER_MONTHS ở backend. */
export const ORDER_MONTH_OPTIONS = [1, 2, 3, 6, 12] as const;

interface DiscountSource {
  discount6mPercent?: number | null;
  discount12mPercent?: number | null;
}

/** % giảm theo số tháng (6 → discount6m, 12 → discount12m). Mirror backend. */
export function getDiscountPercent(months: number, pkg: DiscountSource): number {
  const raw = months >= 12 ? pkg.discount12mPercent : months >= 6 ? pkg.discount6mPercent : 0;
  return Math.min(100, Math.max(0, raw ?? 0));
}

/** Giá hiển thị — cùng công thức với backend `computeOrderAmount` (backend vẫn là nguồn sự thật). */
export function computeOrderPrice(
  priceMonthly: number,
  months: number,
  pkg: DiscountSource,
): { gross: number; discountPercent: number; amount: number } {
  const discountPercent = getDiscountPercent(months, pkg);
  const gross = priceMonthly * months;
  const amount = discountPercent > 0 ? Math.round(gross * (1 - discountPercent / 100)) : gross;
  return { gross, discountPercent, amount };
}

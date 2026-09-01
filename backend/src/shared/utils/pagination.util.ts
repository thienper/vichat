/**
 * Tiện ích phân trang dùng chung cho các endpoint danh sách của admin.
 *
 * Trước đây mỗi controller tự `parseInt(limit, 10)` nên có 2 lỗ:
 *   - `?limit=999999` kéo trọn bảng về trong một query (cạn RAM / nghẽn DB).
 *   - `?page=abc` cho NaN và `?page=0` cho skip âm, cả hai đều làm Prisma throw 500.
 */

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Ép query string về số nguyên dương, chặn NaN và giá trị <= 0. */
export function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Số trang an toàn (>= 1). */
export function resolvePage(raw?: string): number {
  return parsePositiveInt(raw, 1);
}

/** Kích thước trang an toàn, luôn bị chặn trên bởi MAX_PAGE_SIZE. */
export function resolveLimit(raw?: string, fallback = DEFAULT_PAGE_SIZE): number {
  return Math.min(parsePositiveInt(raw, fallback), MAX_PAGE_SIZE);
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Đóng gói kết quả theo shape chung `{ items, total, page, limit, totalPages }`. */
export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Tiện ích thuần (không phụ thuộc Nest/DB) cho tính năng "Đa dạng hoá tin nhắn":
 * - kiểm tra biến thể AI sinh ra có giữ nguyên biến/link/mã/số của bản gốc không,
 * - parse JSON trả về từ LLM,
 * - chọn biến thể khi gửi (xoay vòng ngẫu nhiên, không lặp liên tiếp).
 */

export const MAX_VARIANTS_PER_MESSAGE = 30;
export const MAX_VARIANT_LENGTH = 4000;

export interface RejectedVariant {
  text: string;
  reason: string;
}

export interface FilterResult {
  accepted: string[];
  rejected: RejectedVariant[];
}

const PLACEHOLDER_RE = /\{[^{}\s]+\}/g;
const URL_RE = /https?:\/\/[^\s)]+/gi;
// Số (kể cả 10%, 1.000.000) — chỉ lấy phần chữ số để tránh lệch do định dạng
const NUMBER_RE = /\d+(?:[.,]\d+)*/g;
// Mã voucher kiểu SALE50, FREESHIP: toàn chữ in hoa/số ASCII, tối thiểu 4 ký tự
const CODE_RE = /\b[A-Z][A-Z0-9]{3,}\b/g;

function unique(list: string[]): string[] {
  return Array.from(new Set(list));
}

function stripUrlsAndCodes(text: string): string {
  return text.replace(URL_RE, ' ').replace(CODE_RE, ' ');
}

/** Các thành phần BẮT BUỘC phải còn nguyên trong mọi biến thể. */
export function extractRequiredTokens(base: string): {
  placeholders: string[];
  urls: string[];
  numbers: string[];
  codes: string[];
} {
  const urls = unique(base.match(URL_RE) ?? []).map((u) => u.replace(/[.,;!?]+$/, ''));
  // Bỏ URL ra trước khi bắt mã; bỏ cả mã ra trước khi bắt số (SALE50 không được tính là số 50)
  const withoutUrls = base.replace(URL_RE, ' ');
  return {
    placeholders: unique(base.match(PLACEHOLDER_RE) ?? []),
    urls,
    numbers: unique(stripUrlsAndCodes(base).match(NUMBER_RE) ?? []),
    codes: unique(withoutUrls.match(CODE_RE) ?? []),
  };
}

/** Chuẩn hoá để so trùng: bỏ hoa/thường, dấu câu, khoảng trắng thừa. */
export function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}{}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kiểm tra 1 biến thể so với bản gốc. Trả về lý do nếu không đạt. */
export function validateVariant(base: string, variant: string): string | null {
  const text = variant.trim();
  if (!text) return 'Nội dung rỗng';
  if (text.length > MAX_VARIANT_LENGTH) return 'Quá dài';

  if (base.trim().length >= 20) {
    const ratio = text.length / base.trim().length;
    if (ratio < 0.4) return 'Ngắn hơn nhiều so với bản gốc (có thể mất ý)';
    if (ratio > 2.5) return 'Dài hơn nhiều so với bản gốc';
  }

  const required = extractRequiredTokens(base);

  for (const p of required.placeholders) {
    if (!text.includes(p)) return `Thiếu biến ${p}`;
  }
  const unknownPlaceholders = (text.match(PLACEHOLDER_RE) ?? []).filter(
    (p) => !required.placeholders.includes(p),
  );
  if (unknownPlaceholders.length > 0) return `Có biến lạ ${unknownPlaceholders[0]}`;

  for (const u of required.urls) {
    if (!text.includes(u)) return 'Thiếu hoặc sai đường link';
  }
  for (const c of required.codes) {
    if (!text.includes(c)) return `Thiếu mã ${c}`;
  }
  const variantNumbers: string[] = stripUrlsAndCodes(text).match(NUMBER_RE) ?? [];
  for (const n of required.numbers) {
    if (!variantNumbers.includes(n)) return `Thiếu hoặc đổi số ${n}`;
  }

  if (normalizeForCompare(text) === normalizeForCompare(base)) {
    return 'Trùng bản gốc';
  }
  return null;
}

/**
 * Lọc danh sách ứng viên: loại biến thể không đạt, trùng bản gốc hoặc trùng nhau
 * (kể cả trùng với các biến thể đã có trong `existing`).
 */
export function filterVariants(
  base: string,
  candidates: string[],
  existing: string[] = [],
): FilterResult {
  const seen = new Set<string>([normalizeForCompare(base), ...existing.map(normalizeForCompare)]);
  const accepted: string[] = [];
  const rejected: RejectedVariant[] = [];

  for (const raw of candidates) {
    const text = String(raw ?? '').trim();
    const reason = validateVariant(base, text);
    if (reason) {
      rejected.push({ text, reason });
      continue;
    }
    const key = normalizeForCompare(text);
    if (seen.has(key)) {
      rejected.push({ text, reason: 'Trùng với biến thể khác' });
      continue;
    }
    seen.add(key);
    accepted.push(text);
  }
  return { accepted, rejected };
}

/** Parse đầu ra của LLM: mảng JSON chuỗi (có thể bọc ```json hoặc chèn lời dẫn). */
export function parseVariantsJson(raw: string): string[] {
  if (!raw) return [];
  const cleaned = raw.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end <= start) return [];
  try {
    const arr = JSON.parse(cleaned.slice(start, end + 1));
    if (!Array.isArray(arr)) return [];
    return arr
      .map((item) => (typeof item === 'string' ? item : (item as any)?.text ?? (item as any)?.content))
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .map((s) => s.trim());
  } catch {
    return [];
  }
}

/** Làm sạch danh sách biến thể nhận từ client trước khi lưu DB. */
export function sanitizeVariantList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const text = item.trim();
    if (!text || text.length > MAX_VARIANT_LENGTH) continue;
    out.push(text);
    if (out.length >= MAX_VARIANTS_PER_MESSAGE) break;
  }
  return out;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Chọn biến thể khi gửi: "túi xáo trộn" — mỗi vòng dùng hết mọi biến thể đúng 1 lần
 * (chia đều) theo thứ tự ngẫu nhiên, và biến thể đầu vòng mới luôn khác biến thể cuối
 * vòng cũ (không gửi 2 tin giống nhau liên tiếp). Tạo 1 instance cho mỗi lượt chạy.
 */
export class VariantPicker {
  private readonly state = new Map<string, { bag: string[]; last?: string }>();

  constructor(private readonly rng: () => number = Math.random) {}

  /**
   * @param key      định danh nguồn tin (vd. `campaign:<id>`), mỗi nguồn có túi riêng
   * @param fallback nội dung gốc, dùng khi không có biến thể nào
   * @param variants danh sách biến thể (có thể rỗng/null)
   */
  next(key: string, fallback: string, variants?: unknown): string {
    const pool = sanitizeVariantList(variants);
    if (pool.length === 0) return fallback;
    if (pool.length === 1) return pool[0];

    let entry = this.state.get(key);
    if (!entry) {
      entry = { bag: [] };
      this.state.set(key, entry);
    }

    if (entry.bag.length === 0) {
      let bag = shuffle(pool, this.rng);
      if (entry.last !== undefined && bag[0] === entry.last) {
        const swapIdx = bag.findIndex((v) => v !== entry!.last);
        if (swapIdx > 0) [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
      entry.bag = bag;
    }

    const chosen = entry.bag.shift() as string;
    entry.last = chosen;
    return chosen;
  }
}

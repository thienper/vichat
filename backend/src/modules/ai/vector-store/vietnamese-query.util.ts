/**
 * ════════════════════════════════════════════════════════════════════════════
 *  VIETNAMESE QUERY ANALYZER & NORMALIZER (ARCH-D SPARSE & ADAPTIVE LAYER)
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Cung cấp chuẩn hóa tiếng Việt (bỏ dấu + đ/Đ), trích xuất mã SKU/thông số
 *  kỹ thuật rời rạc, mở rộng từ viết tắt CSKH tiếng Việt, trích xuất khoảng
 *  giá và phân loại truy vấn để gán trọng số RRF thích ứng (Query-Adaptive RRF).
 */

export type QueryCategory =
  | 'exact_sku'
  | 'spec_constraint'
  | 'multi_source'
  | 'semantic'
  | 'chitchat';

export interface PriceConstraint {
  minPrice?: number;
  maxPrice?: number;
}

export interface StructuredSpec {
  unit: string;
  value: number;
  canonical: string;
}

const INTEGER_SCALE_THOUSAND_UNITS = new Set<string>([
  'mah', 'wh', 'w', 'hz', 'khz', 'ml', 'gr', 'mm', 'mb', 'gb',
]);

const PRUNABLE_SPEC_UNITS = new Set<string>([
  'mah', 'wh', 'w', 'kw', 'gb', 'tb', 'hz', 'inch',
]);

export interface QueryAnalysis {
  rawQuery: string;
  normalizedQuery: string;
  category: QueryCategory;
  isChitchat: boolean;
  skuTokens: string[];
  specTokens: string[];
  priceConstraint: PriceConstraint;
  wDense: number;
  wSparse: number;
  ftsTsQuery: string;
  wantsProduct: boolean;
  wantsPolicy: boolean;
}

/**
 * Từ điển mở rộng viết tắt phổ biến trong chat bán hàng tiếng Việt
 */
const VIETNAMESE_ABBREVIATIONS: Readonly<Record<string, string[]>> = {
  bh: ['bao', 'hanh'],
  bhdt: ['bao', 'hanh', 'dien', 'tu'],
  sp: ['san', 'pham'],
  ck: ['chuyen', 'khoan'],
  stk: ['so', 'tai', 'khoan'],
  sdt: ['so', 'dien', 'thoai'],
  dt: ['dien', 'thoai'],
  ship: ['giao', 'hang', 'van', 'chuyen'],
  freeship: ['mien', 'phi', 'van', 'chuyen'],
  cod: ['thanh', 'toan', 'khi', 'nhan', 'hang'],
  hd: ['hoa', 'don'],
  vat: ['hoa', 'don', 'vat'],
  dc: ['dia', 'chi'],
  km: ['khuyen', 'mai', 'giam', 'gia'],
  sale: ['giam', 'gia', 'khuyen', 'mai'],
  sl: ['so', 'luong'],
  ib: ['tu', 'van'],
};

/**
 * Stopwords tiếng Việt nhiễu trong câu chat nhưng không mang nghĩa tra cứu
 */
const VIETNAMESE_STOPWORDS = new Set<string>([
  'a', 'ad', 'ah', 'ak', 'anh', 'ban', 'ben', 'cac', 'cai', 'chi', 'cho',
  'chua', 'co', 'coi', 'cua', 'da', 'dang', 'day', 'de', 'di', 'do', 'dum',
  'duoc', 'em', 'gi', 'giup', 'hay', 'hem', 'hk', 'ho', 'hoi', 'hok', 'hong',
  'k', 'kh', 'khong', 'ko', 'la', 'lam', 'luon', 'ma', 'may', 'minh', 'muon', 'nao',
  'nay', 'ne', 'neu', 'nghen', 'nha', 'nhe', 'nhieu', 'nhung', 'no', 'nua',
  'oi', 'qua', 'rat', 'roi', 'sao', 'shop', 'tai', 'the', 'thi', 'toi', 'tui',
  'tu', 'va', 'vai', 'vay', 've', 'voi', 'vua', 'xem',
]);

const CHITCHAT_EXACT_SET = new Set<string>([
  'ok', 'oki', 'okie', 'okay', 'ok em', 'ok shop', 'ok nha', 'ok nhe', 'ok ban',
  'cam on', 'cam on em', 'cam on shop', 'cam on nha', 'cam on ban', 'thanks',
  'thank you', 'tks', 'ty', 'chao', 'chao em', 'chao shop', 'chao ban',
  'xin chao', 'hello', 'hi', 'hey', 'alo', 'alo shop', 'alo em',
  'da', 'vang', 'uh', 'u', 'um', 'uk', 'ukie', 'tot qua', 'dep qua',
  'haha', 'hihi', 'hehe', 'kkk', 'ok a', 'da ok', 'da vang', 'da cam on',
  'de minh suy nghi', 'de anh suy nghi', 'de chi suy nghi', 'de xem lai',
]);

const POLICY_KEYWORDS = [
  'bao hanh', 'doi tra', 'hoan tien', 'van chuyen', 'giao hang', 'phi ship',
  'freeship', 'thanh toan', 'tra gop', 'chinh sach', 'quy dinh', 'sla',
  'lap dat', 'hoa don', 'vat', 'chinh hang', 'loi', 'roi vo', 'vao nuoc',
  'hong', 'hu', 'sua chua', 'khieu nai', 'bao tri', '1 doi 1', 'cam ket',
  'bh', 'ship', 'cod', 'ck', 'stk',
];

const PRODUCT_KEYWORDS = [
  'mau', 'san pham', 'sp', 'gia', 'bao nhieu', 'hang', 'ton kho', 'con hang',
  'mua', 'dat', 'thong so', 'cau hinh', 'pin', 'ram', 'bo nho', 'sac',
  'tai nghe', 'loa', 'ban phim', 'chuot', 'khoa', 'giay', 'ao', 'quan',
  'tui', 'vi', 'dong ho', 'laptop', 'dien thoai', 'may anh', 'man hinh',
  'cong suat', 'size', 'kich thuoc', 'mau sac', 'chat lieu', 'model', 'ma',
];

/**
 * Chuẩn hóa chuỗi tiếng Việt về không dấu, chữ thường (xử lý triệt để đ/Đ).
 */
export function normalizeVietnamese(input: string): string {
  if (!input) return '';
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Trích xuất mã SKU / Model sản phẩm (ví dụ: TP-PH-004, KB-MECH-01, SP001, P20).
 */
export function extractSkuTokens(query: string): string[] {
  if (!query) return [];
  const normalized = normalizeVietnamese(query);
  const found = new Set<string>();

  // 1. Mã có dấu gạch nối hoặc gạch dưới: tp-ph-004, kb-mech-01, sp_002
  const hyphenSkuRegex = /\b[a-z]{1,6}[-_][a-z0-9]{1,8}(?:[-_][a-z0-9]{1,8})*\b/g;
  for (const m of normalized.matchAll(hyphenSkuRegex)) {
    const token = m[0];
    // Phải chứa ít nhất 1 chữ số để tránh nhầm từ ghép tiếng Anh thông thường (ví dụ: "1-1" bị loại vì bắt đầu bằng số)
    if (/\d/.test(token) && token.length >= 4) {
      found.add(token);
    }
  }

  // 2. Mã liền chữ + số dạng SP001, P20, X100, S24, M3 (tránh nhầm đơn vị đo lường như 16gb, 6000mah)
  const compactSkuRegex = /\b[a-z]{1,4}\d{1,6}[a-z]?\b/g;
  const nonSkuUnitOrCommon = /^(?:t[2-8]|q\d{1,2}|p\d|v\d|ip\d{2}|g\d|k\d|m\d)$/i;
  for (const m of normalized.matchAll(compactSkuRegex)) {
    const token = m[0];
    if (token.length >= 3 && !nonSkuUnitOrCommon.test(token)) {
      found.add(token);
    }
  }

  return Array.from(found);
}

function parseSpecNumericValue(rawNumber: string, unit: string): number {
  if (INTEGER_SCALE_THOUSAND_UNITS.has(unit) && /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber)) {
    return parseInt(rawNumber.replace(/[.,]/g, ''), 10);
  }
  return parseFloat(rawNumber.replace(',', '.'));
}

function formatCanonicalSpecNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(2)));
}

/**
 * Trích xuất thông số kỹ thuật có cấu trúc (đơn vị + giá trị số chuẩn hóa),
 * hỗ trợ cách viết tắt tiếng Việt như "10k mah" → 10000mah, "10.000 mAh" → 10000mah,
 * khoảng giá trị "10.000 đến 20.000mAh" hoặc "10k hay 20k mah".
 */
export function extractStructuredSpecs(text: string): StructuredSpec[] {
  if (!text) return [];
  const normalized = normalizeVietnamese(text);
  const specMap = new Map<string, StructuredSpec>();

  const addSpec = (unit: string, value: number): void => {
    if (!Number.isFinite(value) || value <= 0) return;
    const canonical = `${formatCanonicalSpecNumber(value)}${unit}`;
    const key = `${unit}:${canonical}`;
    if (!specMap.has(key)) {
      specMap.set(key, { unit, value, canonical });
    }
  };

  // 1a. Dạng viết tắt cặp k/ngàn/nghìn kèm mAh: "10k hay 20k mah", "10k - 20k mah"
  const pairedKMahRegex =
    /\b(\d+(?:[.,]\d+)?)\s*(?:k|ngan|nghin)\s*(?:den|toi|hay|hoac|-|~|\/)\s*(\d+(?:[.,]\d+)?)\s*(?:k|ngan|nghin)?\s*(mah)\b/g;
  for (const m of normalized.matchAll(pairedKMahRegex)) {
    const v1 = Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
    const v2Raw = parseFloat(m[2].replace(',', '.'));
    const v2 = v2Raw < 500 ? Math.round(v2Raw * 1000) : Math.round(v2Raw);
    addSpec('mah', v1);
    addSpec('mah', v2);
  }

  // 1b. Dạng viết tắt đơn k/ngàn/nghìn kèm mAh: "10k mah", "20kmah", "10.5k mAh", "10 nghìn mah"
  const singleKMahRegex = /\b(\d+(?:[.,]\d+)?)\s*(?:k|ngan|nghin)\s*(mah)\b/g;
  for (const m of normalized.matchAll(singleKMahRegex)) {
    const val = Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
    addSpec('mah', val);
  }

  // 2. Dạng cặp/khoảng thông số dùng chung đơn vị ở cuối: "10.000 đến 20.000mAh", "16 hay 32gb"
  const pairedUnitRegex =
    /\b(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:den|toi|hay|hoac|-|~|\/)\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(gb|tb|mb|mah|wh|w|kw|hz|khz|inch|mm|cm|kg|gr|ml|mp)\b/g;
  for (const m of normalized.matchAll(pairedUnitRegex)) {
    const unit = m[3];
    addSpec(unit, parseSpecNumericValue(m[1], unit));
    addSpec(unit, parseSpecNumericValue(m[2], unit));
  }

  // 3. Dạng tiêu chuẩn kèm dấu phân tách hàng nghìn hoặc số thập phân: "10.000 mAh", "22.5W", "16GB"
  const standardSpecRegex =
    /\b(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(gb|tb|mb|mah|wh|w|kw|hz|khz|inch|mm|cm|kg|gr|ml|thang|ngay|nam|gio|phut|v|a|mp)\b/g;
  for (const m of normalized.matchAll(standardSpecRegex)) {
    const unit = m[2];
    addSpec(unit, parseSpecNumericValue(m[1], unit));
  }

  return Array.from(specMap.values());
}

/**
 * Trích xuất thông số kỹ thuật rời rạc (RAM 16GB, pin 10k mah / 6000mAh, 65W, IP68, 120Hz, 1 đổi 1...).
 */
export function extractSpecTokens(query: string): string[] {
  if (!query) return [];
  const normalized = normalizeVietnamese(query);
  const found = new Set<string>();

  for (const spec of extractStructuredSpecs(query)) {
    found.add(spec.canonical);
  }

  const ipRegex = /\bip\d{2}\b/g;
  for (const m of normalized.matchAll(ipRegex)) {
    found.add(m[0]);
  }

  if (/\b1\s*(?:doi|-)\s*1\b/.test(normalized)) {
    found.add('1 doi 1');
  }

  return Array.from(found);
}

/**
 * Loại bỏ ứng viên sản phẩm có thông số kỹ thuật MÂU THUẪN TRỰC TIẾP với yêu cầu của khách
 * (ví dụ: khách chốt 10k mAh / 10000mAh và kho có mẫu 10000mAh → loại bỏ mẫu 20000mAh).
 * An toàn tuyệt đối: chỉ loại khi có ít nhất 1 sản phẩm khớp thông số đó; nếu 0 mẫu khớp
 * (khách hỏi loại kho không bán) thì giữ nguyên ứng viên để LLM tự giải thích.
 */
export function pruneConflictingSpecProducts<T>(
  items: T[],
  getItemText: (item: T) => string,
  queryText: string,
): T[] {
  if (items.length <= 1 || !queryText || !queryText.trim()) {
    return items;
  }

  const querySpecs = extractStructuredSpecs(queryText).filter((s) =>
    PRUNABLE_SPEC_UNITS.has(s.unit),
  );
  if (querySpecs.length === 0) {
    return items;
  }

  const requestedByUnit = new Map<string, number[]>();
  for (const spec of querySpecs) {
    const existing = requestedByUnit.get(spec.unit) || [];
    if (!existing.includes(spec.value)) {
      existing.push(spec.value);
    }
    requestedByUnit.set(spec.unit, existing);
  }

  const normalizedQuery = normalizeVietnamese(queryText);
  const isRangeQuery = /(?:tu\s+\d|\d\s*(?:k|ngan|nghin)?\s*(?:den|toi|-|~)\s*\d)/.test(
    normalizedQuery,
  );

  const itemSpecCache = new Map<T, Map<string, number[]>>();
  for (const item of items) {
    const specs = extractStructuredSpecs(getItemText(item));
    const byUnit = new Map<string, number[]>();
    for (const spec of specs) {
      const vals = byUnit.get(spec.unit) || [];
      if (!vals.includes(spec.value)) {
        vals.push(spec.value);
      }
      byUnit.set(spec.unit, vals);
    }
    itemSpecCache.set(item, byUnit);
  }

  const valueMatchesRequested = (itemValue: number, requestedValues: number[]): boolean => {
    if (isRangeQuery && requestedValues.length >= 2) {
      const minVal = Math.min(...requestedValues);
      const maxVal = Math.max(...requestedValues);
      return itemValue >= minVal * 0.95 && itemValue <= maxVal * 1.05;
    }
    return requestedValues.some(
      (rv) => Math.abs(itemValue - rv) <= Math.max(rv * 0.05, 0.01),
    );
  };

  let filtered = [...items];
  for (const [unit, requestedValues] of requestedByUnit.entries()) {
    const matchingItems = filtered.filter((item) => {
      const itemVals = itemSpecCache.get(item)?.get(unit);
      return Boolean(
        itemVals && itemVals.length > 0 && itemVals.some((v) => valueMatchesRequested(v, requestedValues)),
      );
    });

    if (matchingItems.length === 0) {
      continue;
    }

    filtered = filtered.filter((item) => {
      const itemVals = itemSpecCache.get(item)?.get(unit);
      if (!itemVals || itemVals.length === 0) {
        return true;
      }
      return itemVals.some((v) => valueMatchesRequested(v, requestedValues));
    });
  }

  return filtered;
}

/**
 * Phân tích ràng buộc khoảng giá tiếng Việt (ví dụ: "dưới 2 triệu", "từ 500k đến 1tr", "tầm 1.5tr").
 */
export function extractPriceConstraints(query: string): PriceConstraint {
  if (!query) return {};
  const normalized = normalizeVietnamese(query);

  const parseAmount = (numStr: string, unit: string): number => {
    const value = parseFloat(numStr.replace(',', '.'));
    if (Number.isNaN(value) || value <= 0) return 0;
    const u = unit.trim();
    if (u.startsWith('tr') || u === 'trieu' || u === 'm') {
      return Math.round(value * 1_000_000);
    }
    if (u === 'k' || u === 'ngan' || u === 'nghin') {
      return Math.round(value * 1_000);
    }
    if (value >= 10_000) {
      return Math.round(value);
    }
    return 0;
  };

  // Khoảng giá: "từ 1tr đến 2tr", "500k - 1.5 triệu", "1 - 2 triệu"
  const rangeMatch = normalized.match(
    /(?:tu\s+)?(\d+(?:[.,]\d+)?)\s*(k|ngan|nghin|tr|trieu|m)?\s*(?:den|toi|-|~)\s*(\d+(?:[.,]\d+)?)\s*(k|ngan|nghin|tr|trieu|m)\b/,
  );
  if (rangeMatch) {
    const unit2 = rangeMatch[4];
    const unit1 = rangeMatch[2] || unit2;
    const min = parseAmount(rangeMatch[1], unit1);
    const max = parseAmount(rangeMatch[3], unit2);
    if (min > 0 && max >= min) {
      return { minPrice: min, maxPrice: max };
    }
  }

  // Giá tối đa: "dưới 2 triệu", "< 500k", "tối đa 1.5tr", "không quá 3tr"
  const maxMatch = normalized.match(
    /(?:duoi|nho hon|toi da|khong qua|<|<=)\s*(\d+(?:[.,]\d+)?)\s*(k|ngan|nghin|tr|trieu|m)\b/,
  );
  if (maxMatch) {
    const max = parseAmount(maxMatch[1], maxMatch[2]);
    if (max > 0) return { maxPrice: max };
  }

  // Giá tối thiểu: "trên 1 triệu", "> 500k", "từ 2tr trở lên"
  const minMatch = normalized.match(
    /(?:tren|lon hon|toi thieu|tu|>|>=)\s*(\d+(?:[.,]\d+)?)\s*(k|ngan|nghin|tr|trieu|m)(?:\s*tro len)?\b/,
  );
  if (minMatch) {
    const min = parseAmount(minMatch[1], minMatch[2]);
    if (min > 0) return { minPrice: min };
  }

  // Giá ước lượng: "tầm 1 triệu", "khoảng 500k"
  const approxMatch = normalized.match(
    /(?:tam|khoang|co)\s*(\d+(?:[.,]\d+)?)\s*(k|ngan|nghin|tr|trieu|m)\b/,
  );
  if (approxMatch) {
    const center = parseAmount(approxMatch[1], approxMatch[2]);
    if (center > 0) {
      return {
        minPrice: Math.round(center * 0.7),
        maxPrice: Math.round(center * 1.3),
      };
    }
  }

  return {};
}

/**
 * Đồng nghĩa khẩu ngữ bán hàng tiếng Việt ↔ tên sản phẩm chuẩn/tiếng Anh trong kho
 * (ưu tiên cụm từ dài trước để tránh mở rộng chéo)
 */
const VIETNAMESE_PRODUCT_SYNONYMS: ReadonlyArray<{
  phrase: string;
  expansions: string[];
  exclusiveGroup?: string;
}> = [
  { phrase: 'day sac', expansions: ['cap', 'cable', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'cap sac', expansions: ['cap', 'cable', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'cu sac', expansions: ['charger', 'gan', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'coc sac', expansions: ['charger', 'gan', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'sac du phong', expansions: ['pin', 'powerbank', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'pin du phong', expansions: ['pin', 'powerbank'], exclusiveGroup: 'sac' },
  { phrase: 'sac', expansions: ['charger', 'sac'], exclusiveGroup: 'sac' },
  { phrase: 'tai nghe', expansions: ['buds', 'headphone'] },
  { phrase: 'dong ho', expansions: ['watch'] },
  { phrase: 'ban phim', expansions: ['keyboard'] },
  { phrase: 'chuot', expansions: ['mouse'] },
];

function containsNormalizedKeyword(normalized: string, keyword: string): boolean {
  if (!normalized || !keyword) return false;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(normalized);
}

/**
 * Trích xuất các từ khóa nội dung + từ đồng nghĩa chính của truy vấn (dùng cho title/category boost)
 */
export function extractQueryContentTerms(query: string): string[] {
  const normalized = normalizeVietnamese(query);
  if (!normalized) return [];

  const terms = new Set<string>();
  const matchedGroups = new Set<string>();

  for (const syn of VIETNAMESE_PRODUCT_SYNONYMS) {
    if (syn.exclusiveGroup && matchedGroups.has(syn.exclusiveGroup)) continue;
    if (containsNormalizedKeyword(normalized, syn.phrase)) {
      if (syn.exclusiveGroup) matchedGroups.add(syn.exclusiveGroup);
      for (const exp of syn.expansions) terms.add(exp);
    }
  }

  for (const token of normalized.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
    if (token.length >= 2 && !VIETNAMESE_STOPWORDS.has(token)) {
      terms.add(token);
    }
  }

  for (const spec of extractStructuredSpecs(query)) {
    terms.add(spec.canonical);
  }

  return Array.from(terms);
}

/**
 * Trích xuất chuỗi thông số từ customAttributes (dùng chung cho VectorStore và Card Selector)
 */
export function formatCustomAttributesText(customAttributes: unknown): string {
  if (!customAttributes) return '';
  if (Array.isArray(customAttributes)) {
    return customAttributes
      .map((attr: unknown) => {
        if (!attr || typeof attr !== 'object') return '';
        const rec = attr as Record<string, unknown>;
        const label = typeof rec.name === 'string' ? rec.name.trim() : '';
        const val = rec.value !== undefined && rec.value !== null ? String(rec.value).trim() : '';
        return label && val ? `${label}: ${val}` : val || label;
      })
      .filter((s) => s.length > 0)
      .join(', ');
  }
  if (typeof customAttributes === 'object') {
    return Object.entries(customAttributes as Record<string, unknown>)
      .map(([k, v]) => (v !== undefined && v !== null ? `${k}: ${String(v).trim()}` : ''))
      .filter((s) => s.length > 0)
      .join(', ');
  }
  return '';
}

/**
 * Gom toàn bộ text chứa thông số của sản phẩm thành 1 chuỗi thống nhất
 */
export function buildProductSpecText(p: {
  code: string;
  name: string;
  description?: string | null;
  unlockFeatures?: string[];
  customAttributes?: unknown;
}): string {
  return [
    p.code,
    p.name,
    p.description || '',
    (p.unlockFeatures || []).join(' '),
    formatCustomAttributesText(p.customAttributes),
  ]
    .filter((part) => part.length > 0)
    .join(' | ');
}

/**
 * Xây dựng biểu thức PostgreSQL tsquery an toàn cho tiếng Việt không dấu
 * (kết hợp mở rộng viết tắt + đồng nghĩa khẩu ngữ + giữ nguyên mã SKU).
 */
export function buildVietnameseFtsQuery(query: string): string {
  const normalized = normalizeVietnamese(query);
  if (!normalized) return '';

  // Chỉ giữ chữ, số, dấu gạch ngang bên trong SKU
  const rawTokens = normalized
    .replace(/[^a-z0-9\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length > 0);

  const clauses: string[] = [];
  const seen = new Set<string>();

  // Mở rộng cụm đồng nghĩa khẩu ngữ trước khi lọc stopword (ưu tiên cụm dài độc quyền theo nhóm)
  const matchedSynGroups = new Set<string>();
  for (const syn of VIETNAMESE_PRODUCT_SYNONYMS) {
    if (syn.exclusiveGroup && matchedSynGroups.has(syn.exclusiveGroup)) continue;
    if (containsNormalizedKeyword(normalized, syn.phrase)) {
      if (syn.exclusiveGroup) matchedSynGroups.add(syn.exclusiveGroup);
      for (const term of syn.expansions) {
        if (!seen.has(term)) {
          seen.add(term);
          clauses.push(term);
        }
      }
    }
  }

  for (const token of rawTokens) {
    if (VIETNAMESE_STOPWORDS.has(token)) continue;
    if (token.length === 1 && !/^\d$/.test(token)) continue;

    // Mã SKU có gạch ngang: tách thành cụm AND để tăng độ chính xác FTS
    if (token.includes('-') && /[a-z]/.test(token) && /\d/.test(token)) {
      const subParts = token
        .split('-')
        .map((p) => p.replace(/[^a-z0-9]/g, ''))
        .filter((p) => p.length > 0);
      if (subParts.length > 0) {
        const skuClause = `(${subParts.join(' & ')})`;
        if (!seen.has(skuClause)) {
          seen.add(skuClause);
          clauses.push(skuClause);
        }
      }
      continue;
    }

    const clean = token.replace(/[^a-z0-9]/g, '');
    if (!clean) continue;

    // Mở rộng viết tắt tiếng Việt (vd: bh -> (bh | (bao & hanh)))
    const expansion = VIETNAMESE_ABBREVIATIONS[clean];
    if (expansion) {
      const expClause = `(${clean} | (${expansion.join(' & ')}))`;
      if (!seen.has(expClause)) {
        seen.add(expClause);
        clauses.push(expClause);
      }
      continue;
    }

    if (!seen.has(clean)) {
      seen.add(clean);
      clauses.push(clean);
    }
  }

  // Bổ sung token thông số đã chuẩn hóa (ví dụ "10k mah" / "10.000 mAh" → "10000mah" & "10000")
  for (const spec of extractStructuredSpecs(query)) {
    const cleanCanonical = spec.canonical.replace(/[^a-z0-9]/g, '');
    if (cleanCanonical && !seen.has(cleanCanonical)) {
      seen.add(cleanCanonical);
      clauses.push(cleanCanonical);
    }
    if (spec.unit === 'mah' && Number.isInteger(spec.value) && spec.value >= 1000) {
      const bareNum = String(spec.value);
      if (!seen.has(bareNum)) {
        seen.add(bareNum);
        clauses.push(bareNum);
      }
    }
  }

  // Fallback nếu mọi từ đều bị lọc bởi stopword
  if (clauses.length === 0) {
    const fallbackTokens = rawTokens
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length > 1);
    return Array.from(new Set(fallbackTokens)).slice(0, 10).join(' | ');
  }

  // Giới hạn tối đa 16 mệnh đề để giữ tốc độ GIN index tối ưu
  return clauses.slice(0, 16).join(' | ');
}

/**
 * Kiểm tra xem tin nhắn có phải xã giao ngắn không cần gọi RAG/Reranker không.
 */
export function isChitchatMessage(query: string): boolean {
  const normalized = normalizeVietnamese(query)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized || normalized.length <= 2) return true;
  if (CHITCHAT_EXACT_SET.has(normalized)) return true;

  // Nếu có số, SKU, từ khóa sản phẩm hoặc chính sách (khớp ranh giới từ — tránh "ao" khớp nhầm "chao") → không phải chitchat
  if (/\d/.test(normalized)) return false;
  if (POLICY_KEYWORDS.some((kw) => containsNormalizedKeyword(normalized, kw))) return false;
  if (PRODUCT_KEYWORDS.some((kw) => containsNormalizedKeyword(normalized, kw))) return false;

  // Câu ngắn <= 5 từ thuộc lời chào / cảm ơn / tán gẫu phổ biến (không chứa từ khóa SP/chính sách)
  const wordCount = normalized.split(' ').length;
  if (
    wordCount <= 5 &&
    /^(?:da\s+)?(?:chao|xin chao|hello|hi|hey|alo|cam on|thanks|thank you|ok|oki|vang|khoe khong|an com)/.test(
      normalized,
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Phân tích toàn diện câu hỏi tiếng Việt để điều phối ARCH-D (Query-Adaptive RRF Weights).
 */
export function analyzeVietnameseQuery(query: string): QueryAnalysis {
  const normalizedQuery = normalizeVietnamese(query);
  const skuTokens = extractSkuTokens(query);
  const specTokens = extractSpecTokens(query);
  const priceConstraint = extractPriceConstraints(query);
  const isChitchat = isChitchatMessage(query);

  const wantsPolicy = POLICY_KEYWORDS.some((kw) => containsNormalizedKeyword(normalizedQuery, kw));
  const wantsProduct =
    skuTokens.length > 0 ||
    specTokens.length > 0 ||
    priceConstraint.minPrice !== undefined ||
    priceConstraint.maxPrice !== undefined ||
    PRODUCT_KEYWORDS.some((kw) => containsNormalizedKeyword(normalizedQuery, kw));

  let category: QueryCategory = 'semantic';
  let wDense = 0.5;
  let wSparse = 0.5;

  if (isChitchat) {
    category = 'chitchat';
    wDense = 0.5;
    wSparse = 0.5;
  } else if (wantsProduct && wantsPolicy) {
    // Nhóm 5 bài báo: Truy vấn lai đa nguồn (sản phẩm + chính sách/SLA)
    category = 'multi_source';
    wDense = 0.5;
    wSparse = 0.5;
  } else if (skuTokens.length > 0) {
    // Nhóm 1 bài báo: Định danh chính xác (SKU, mã SP) -> ưu tiên Sparse
    category = 'exact_sku';
    wDense = 0.35;
    wSparse = 0.65;
  } else if (
    specTokens.length > 0 ||
    priceConstraint.minPrice !== undefined ||
    priceConstraint.maxPrice !== undefined
  ) {
    // Nhóm 2 bài báo: Ràng buộc thông số kỹ thuật / giá -> ưu tiên nhẹ Sparse + Pre-filter
    category = 'spec_constraint';
    wDense = 0.4;
    wSparse = 0.6;
  } else {
    // Nhóm 3 & 4: Tương đương ngữ nghĩa, diễn đạt gián tiếp -> ưu tiên Dense
    category = 'semantic';
    wDense = 0.6;
    wSparse = 0.4;
  }

  return {
    rawQuery: query,
    normalizedQuery,
    category,
    isChitchat,
    skuTokens,
    specTokens,
    priceConstraint,
    wDense,
    wSparse,
    ftsTsQuery: buildVietnameseFtsQuery(query),
    wantsProduct,
    wantsPolicy,
  };
}

import { MatchedProductItem } from './tools/product-search.tool';
import {
  buildProductSpecText,
  normalizeVietnamese,
  pruneConflictingSpecProducts,
} from '../vector-store/vietnamese-query.util';

export interface RagProductHint {
  sourceId: string;
  code: string;
  name: string;
}

export interface CardSelectionOutcome {
  selectedCards: MatchedProductItem[];
  missingCodesToHydrate: string[];
}

interface UnifiedProductRef {
  key: string;
  code: string;
  name: string;
  candidate?: MatchedProductItem;
}

const GENERIC_PROSE_TOKENS = new Set<string>([
  'san', 'pham', 'mau', 'loai', 'hang', 'chinh', 'cao', 'cap', 'thong', 'minh',
  'dien', 'tu', 'nho', 'gon', 'lon', 'dep', 'ben', 'tot', 'moi', 'gia', 're',
  'sac', 'pin', 'du', 'phong', 'day', 'khong', 'co', 'cho', 'voi', 'cua', 'va',
  'hoac', 'den', 'trang', 'xanh', 'do', 'bac', 'vang', 'hong', 'xam', 'tim',
  'cam', 'nau', 'anh', 'chi', 'em', 'ben', 'shop', 'gui', 'xem', 'thu', 'nha',
  'tai', 'nghe', 'loa', 'ban', 'phim', 'chuot', 'khoa', 'giay', 'ao', 'quan',
  'tui', 'dong', 'ho', 'cu', 'bo', 'may', 'usb', 'type', 'nhanh', 'smart', 'home', 'mini',
]);

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasWordToken = (haystack: string, token: string): boolean =>
  Boolean(token) && new RegExp(`(?<![a-z0-9])${escapeRegex(token)}(?![a-z0-9])`, 'i').test(haystack);

function findExplicitlyMentionedRefs(
  refs: UnifiedProductRef[],
  normReply: string,
  compactNumReply: string,
): UnifiedProductRef[] {
  if (refs.length === 0 || !normReply) return [];

  const tokenDocFreq = new Map<string, number>();
  const refTokens = new Map<string, string[]>();

  for (const r of refs) {
    const tokens = Array.from(
      new Set(
        normalizeVietnamese(r.name)
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length >= 2),
      ),
    );
    refTokens.set(r.key, tokens);
    for (const t of tokens) {
      tokenDocFreq.set(t, (tokenDocFreq.get(t) || 0) + 1);
    }
  }

  return refs.filter((r) => {
    const normCode = normalizeVietnamese(r.code);
    if (normCode.length >= 3 && hasWordToken(normReply, normCode)) return true;

    const normName = normalizeVietnamese(r.name);
    if (normName.length >= 4 && (normReply.includes(normName) || compactNumReply.includes(normName))) {
      return true;
    }

    const tokens = refTokens.get(r.key) || [];
    // Khi chỉ có 1 ref, vẫn kiểm tra mã model/tên riêng; khi nhiều ref, lọc bỏ từ dùng chung toàn tập
    const distinctive =
      refs.length > 1
        ? tokens.filter((t) => (tokenDocFreq.get(t) || 0) < refs.length)
        : tokens;

    return distinctive.some((token) => {
      if (/[a-z]/.test(token) && /\d/.test(token)) {
        return hasWordToken(normReply, token) || hasWordToken(compactNumReply, token);
      }
      if (/^\d{4,}$/.test(token)) {
        return new RegExp(`(?<![0-9])${escapeRegex(token)}(?:mah|w|gb|tb|hz)?(?![0-9])`, 'i').test(
          compactNumReply,
        );
      }
      return token.length >= 3 && !GENERIC_PROSE_TOKENS.has(token) && hasWordToken(normReply, token);
    });
  });
}

function cleanCardCode(part: string): string {
  return part
    .replace(/^(?:mã\s*sp|mã|code)\s*[:#-]?\s*/i, '')
    .replace(/^[\[\]#"'`\s]+|[\[\]"'`\s]+$/g, '')
    .trim()
    .toUpperCase();
}

/**
 * Bộ chọn thẻ sản phẩm 3 tầng hợp nhất (Single Source of Truth giữa Proactive/Tool Search & Layer 4 ARCH-D):
 * 1. Parse thẻ ẩn `[SEND_CARDS: CODE1, CODE2]` / `[SEND_CARDS: NONE]` — hỗ trợ hydrate từ DB nếu LLM chọn mã từ Layer 4.
 *    TUYỆT ĐỐI KHÔNG rơi ngược về gửi thẻ sai khi LLM đã chỉ định đích danh mã khác.
 * 2. Fallback đối chiếu tên/mã trên TOÀN BỘ sản phẩm trong ngữ cảnh (kể cả khi `candidates.length === 1`),
 *    chặn gửi thẻ nhầm khi AI đang hỏi làm rõ nhu cầu hoặc báo hết hàng.
 * 3. Chốt chặn loại bỏ sản phẩm có thông số mâu thuẫn với yêu cầu của khách + giới hạn số lượng cuối cùng.
 */
export function resolveFinalProductCards(params: {
  candidates: MatchedProductItem[];
  ragProductHints?: RagProductHint[];
  rawReply: string;
  userQuery: string;
  searchQuery?: string;
  maxCards?: number;
}): CardSelectionOutcome {
  const { candidates, ragProductHints = [], rawReply, userQuery, searchQuery, maxCards } = params;
  const combinedSpecQuery = [userQuery, searchQuery].filter((s) => Boolean(s && s.trim())).join(' ');
  const applyCap = (items: MatchedProductItem[]): MatchedProductItem[] =>
    maxCards && maxCards > 0 ? items.slice(0, maxCards) : items;

  const byCode = new Map(candidates.map((c) => [c.code.trim().toUpperCase(), c]));

  // ─── LAYER 1: Explicit [SEND_CARDS: ...] contract ───
  const tagMatches = Array.from(rawReply.matchAll(/\[\s*SEND_CARDS\s*:\s*([^\]]*)\]/gi));
  if (tagMatches.length > 0) {
    const rawTag = (tagMatches[tagMatches.length - 1][1] || '').trim();
    if (!rawTag || /^(?:none|empty|null|khong|không|0|-)$/i.test(rawTag)) {
      return { selectedCards: [], missingCodesToHydrate: [] };
    }

    const seenCodes = new Set<string>();
    const selectedCards: MatchedProductItem[] = [];
    const missingCodesToHydrate: string[] = [];

    for (const part of rawTag.split(/[,;\n|]+/)) {
      const code = cleanCardCode(part);
      if (!code || seenCodes.has(code)) continue;
      seenCodes.add(code);

      const hit = byCode.get(code);
      if (hit) {
        selectedCards.push(hit);
      } else if (/^[A-Z0-9][A-Z0-9_-]{1,30}$/.test(code)) {
        missingCodesToHydrate.push(code);
      }
    }

    const pruned =
      selectedCards.length > 1
        ? pruneConflictingSpecProducts(selectedCards, (p) => buildProductSpecText(p), combinedSpecQuery)
        : selectedCards;

    return {
      selectedCards: applyCap(pruned),
      missingCodesToHydrate:
        maxCards && maxCards > 0
          ? missingCodesToHydrate.slice(0, Math.max(0, maxCards - pruned.length))
          : missingCodesToHydrate,
    };
  }

  if (candidates.length === 0 && ragProductHints.length === 0) {
    return { selectedCards: [], missingCodesToHydrate: [] };
  }

  // ─── LAYER 2: Unified Reply-Mention Alignment (candidates + Layer 4 RAG products) ───
  const replyWithoutTags = rawReply
    .replace(/\[\s*SEND_CARDS\s*:[^\]]*\]?/gi, '')
    .replace(/\[\s*NEED_HANDOVER\s*\]/gi, '')
    .trim();
  const normReply = normalizeVietnamese(replyWithoutTags);
  const compactNumReply = normReply.replace(/(\d)[.,](?=\d{3}\b)/g, '$1');

  // Kiểm tra trước trường hợp báo KHÔNG CÓ / CHƯA KINH DOANH mà không có ý định gửi mẫu thay thế
  const statesUnavailable =
    /(?:chua kinh doanh|khong kinh doanh|khong ban|chua ban|ngung ban|het hang)/.test(normReply) ||
    /(?:chua co|khong co)\s+(?:mau|san pham|sp|loai|dong|hang|mat hang)/.test(normReply) ||
    /\b(?:chua co mau nao|khong co mau nao|hien chua co|ben em chua co)\b/.test(normReply);
  const offersCardsOrAlternatives =
    /\b(?:em gui|gui anh|gui chi|xem thu|xem qua|tham khao|ben duoi|thay the|tuong tu|gan giong|may mau|vai mau|gui kem)\b/.test(
      normReply,
    );

  if (statesUnavailable && !offersCardsOrAlternatives) {
    return { selectedCards: [], missingCodesToHydrate: [] };
  }

  const unifiedRefs: UnifiedProductRef[] = [];
  const seenRefCodes = new Set<string>();
  for (const c of candidates) {
    const codeKey = c.code.trim().toUpperCase();
    seenRefCodes.add(codeKey);
    unifiedRefs.push({ key: `cand:${c.id}`, code: c.code, name: c.name, candidate: c });
  }
  for (const h of ragProductHints) {
    const codeKey = h.code.trim().toUpperCase();
    if (!codeKey || seenRefCodes.has(codeKey)) continue;
    seenRefCodes.add(codeKey);
    unifiedRefs.push({ key: `rag:${h.sourceId}`, code: h.code, name: h.name });
  }

  const mentioned = findExplicitlyMentionedRefs(unifiedRefs, normReply, compactNumReply);
  if (mentioned.length > 0) {
    const mentionedCards: MatchedProductItem[] = [];
    const missingCodes: string[] = [];

    for (const ref of mentioned) {
      if (ref.candidate) {
        mentionedCards.push(ref.candidate);
      } else if (ref.code) {
        missingCodes.push(ref.code.trim().toUpperCase());
      }
    }

    const pruned =
      mentionedCards.length > 1
        ? pruneConflictingSpecProducts(mentionedCards, (p) => buildProductSpecText(p), combinedSpecQuery)
        : mentionedCards;

    return {
      selectedCards: applyCap(pruned),
      missingCodesToHydrate:
        maxCards && maxCards > 0
          ? missingCodes.slice(0, Math.max(0, maxCards - pruned.length))
          : missingCodes,
    };
  }

  // Nếu AI đang hỏi ngược lại khách để làm rõ nhu cầu (kết thúc bằng '?') mà không nhắc tên mẫu hay câu gửi mẫu → không xả thẻ sớm
  if (replyWithoutTags.endsWith('?') && !offersCardsOrAlternatives) {
    return { selectedCards: [], missingCodesToHydrate: [] };
  }

  // ─── LAYER 3: Hard Spec Contradiction Pruner ───
  const pruned = pruneConflictingSpecProducts(candidates, (p) => buildProductSpecText(p), combinedSpecQuery);
  return {
    selectedCards: applyCap(pruned),
    missingCodesToHydrate: [],
  };
}

/**
 * Helper tương thích ngược cho các unit test gọi trực tiếp trên mảng ứng viên
 */
export function selectFinalProductCards(
  candidates: MatchedProductItem[],
  rawReply: string,
  userQuery: string,
  searchQuery?: string,
): MatchedProductItem[] {
  return resolveFinalProductCards({ candidates, rawReply, userQuery, searchQuery }).selectedCards;
}

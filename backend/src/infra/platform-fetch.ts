/**
 * Platform fetch wrapper.
 *
 * Helper dùng để wrap tất cả `fetch()` calls tới platform API (FB/IG/Zalo/Telegram/LLM).
 * Đảm bảo:
 * 1. AbortSignal.timeout — không để request treo vô hạn.
 * 2. Phân loại error đúng loại để OutboundProcessor quyết định retry strategy:
 *    - 429 → throw RateLimitError (move to delayed, không tính attempt)
 *    - 401/403/400 → throw NonRetryableError (fail ngay → DLQ)
 *    - 5xx/timeout/network → throw generic Error (retry với backoff)
 * 3. Logging consistent — log attempt count + latency.
 */

import { Logger } from '@nestjs/common';
import { RateLimitError, NonRetryableError } from './queue/rate-limit.error';

export interface PlatformFetchOptions {
  /** URL của platform API */
  url: string;
  /** HTTP method (mặc định GET) */
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Request headers */
  headers?: Record<string, string>;
  /** Request body (string hoặc object sẽ auto JSON.stringify) */
  body?: string | Record<string, unknown>;
  /** Timeout ms (AbortSignal). Mặc định 5s cho tất cả platform. */
  timeoutMs?: number;
  /** Tên platform (cho log). vd: 'facebook', 'zalo', 'telegram'. */
  platform: string;
  /** Endpoint label cho log. vd: 'send-message', 'resolve-profile'. */
  endpoint: string;
}

export interface PlatformFetchSuccess<T> {
  ok: true;
  status: number;
  data: T;
  latencyMs: number;
}

export interface PlatformFetchError {
  ok: false;
  status: number;
  errorBody: any;
  latencyMs: number;
  /** Loại lỗi để caller quyết định */
  kind: 'rate-limit' | 'non-retryable' | 'retryable';
  retryAfterSeconds?: number;
}

/**
 * Wrapper cho platform fetch. Caller xử lý theo `result.ok`.
 *
 * Lưu ý: Hàm này KHÔNG throw — trả union type để caller dễ xử lý.
 * Trong OutboundProcessor, caller sẽ dựa trên `result.kind` để throw error phù hợp.
 */
export async function platformFetch<T = any>(
  options: PlatformFetchOptions,
): Promise<PlatformFetchSuccess<T> | PlatformFetchError> {
  const logger = new Logger('PlatformFetch');
  const timeoutMs = options.timeoutMs ?? 5_000;
  const startMs = Date.now();

  try {
    const fetchOptions: RequestInit = {
      method: options.method ?? 'GET',
      headers: options.headers ?? { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    };
    if (options.body !== undefined) {
      fetchOptions.body =
        typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    const res = await fetch(options.url, fetchOptions);
    const latencyMs = Date.now() - startMs;

    // Đọc response body — handle empty
    let data: any = null;
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      try {
        data = await res.json();
      } catch {
        data = null;
      }
    } else {
      data = await res.text().catch(() => null);
    }

    if (res.ok) {
      return { ok: true, status: res.status, data: data as T, latencyMs };
    }

    // ── Error handling ──
    // 429 Rate Limit — Stripe/Shopify pattern: respect Retry-After header.
    if (res.status === 429) {
      const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
      logger.warn(
        `[${options.platform}:${options.endpoint}] 429 rate limit (${latencyMs}ms). Retry-After: ${retryAfter}s`,
      );
      return {
        ok: false,
        status: 429,
        errorBody: data,
        latencyMs,
        kind: 'rate-limit',
        retryAfterSeconds: retryAfter,
      };
    }

    // 401/403 → credentials expired/invalid. Không retry được → DLQ.
    if (res.status === 401 || res.status === 403) {
      logger.error(
        `[${options.platform}:${options.endpoint}] ${res.status} auth failed (${latencyMs}ms): ${JSON.stringify(data)}`,
      );
      return { ok: false, status: res.status, errorBody: data, latencyMs, kind: 'non-retryable' };
    }

    // 400 → bad request (validation). Không retry được.
    if (res.status === 400) {
      logger.error(
        `[${options.platform}:${options.endpoint}] 400 bad request (${latencyMs}ms): ${JSON.stringify(data)}`,
      );
      return { ok: false, status: 400, errorBody: data, latencyMs, kind: 'non-retryable' };
    }

    // 5xx → server error. Retry với backoff.
    if (res.status >= 500) {
      logger.error(
        `[${options.platform}:${options.endpoint}] ${res.status} server error (${latencyMs}ms): ${JSON.stringify(data)}`,
      );
      return { ok: false, status: res.status, errorBody: data, latencyMs, kind: 'retryable' };
    }

    // Mặc định → retry.
    logger.warn(
      `[${options.platform}:${options.endpoint}] ${res.status} unexpected status (${latencyMs}ms): ${JSON.stringify(data)}`,
    );
    return { ok: false, status: res.status, errorBody: data, latencyMs, kind: 'retryable' };
  } catch (err) {
    const latencyMs = Date.now() - startMs;
    const errMsg = err instanceof Error ? err.message : String(err);

    // AbortError do timeout → retry.
    if (err instanceof Error && err.name === 'AbortError') {
      logger.error(
        `[${options.platform}:${options.endpoint}] TIMEOUT sau ${timeoutMs}ms (latency=${latencyMs}ms)`,
      );
      return {
        ok: false,
        status: 0,
        errorBody: { timeout: true, message: errMsg },
        latencyMs,
        kind: 'retryable',
      };
    }

    // Network error → retry.
    logger.error(
      `[${options.platform}:${options.endpoint}] NETWORK ERROR (${latencyMs}ms): ${errMsg}`,
    );
    return {
      ok: false,
      status: 0,
      errorBody: { message: errMsg },
      latencyMs,
      kind: 'retryable',
    };
  }
}

/**
 * Parse Retry-After header. RFC 7231: có thể là số giây hoặc HTTP-date.
 * Returns số giây (mặc định 60s nếu không parse được).
 */
function parseRetryAfter(header: string | null): number {
  if (!header) return 60;
  const seconds = parseInt(header, 10);
  if (Number.isFinite(seconds)) return Math.min(seconds, 3600); // cap 1h
  try {
    const retryDate = new Date(header);
    const diffMs = retryDate.getTime() - Date.now();
    return Math.min(Math.max(Math.ceil(diffMs / 1000), 1), 3600);
  } catch {
    return 60;
  }
}

/**
 * Helper cho caller: throw error phù hợp với error kind. Dùng ngay sau khi nhận
 * PlatformFetchError từ platformFetch().
 */
export function throwForFetchError(
  result: PlatformFetchError,
  contextMessage: string,
): never {
  switch (result.kind) {
    case 'rate-limit':
      throw new RateLimitError(
        `${contextMessage}: ${result.status} rate limit`,
        result.retryAfterSeconds ?? 60,
      );
    case 'non-retryable':
      // Meta (FB/IG) OAuthException code 190: Page token hết hạn / bị vô hiệu hóa → cần kết nối lại kênh.
      if (result.errorBody?.error?.code === 190) {
        throw new NonRetryableError(
          'Token Facebook/Instagram của kênh đã hết hạn hoặc bị vô hiệu hóa (đổi mật khẩu hoặc Meta thu hồi phiên). Vui lòng vào Cài đặt → Tài khoản kênh để kết nối lại kênh.',
          result.status,
        );
      }
      throw new NonRetryableError(
        `${contextMessage}: ${result.status} ${JSON.stringify(result.errorBody)?.slice(0, 200)}`,
        result.status,
      );
    case 'retryable':
      throw new Error(
        `${contextMessage}: ${result.status || 'NETWORK'} ${JSON.stringify(result.errorBody)?.slice(0, 200)}`,
      );
  }
}
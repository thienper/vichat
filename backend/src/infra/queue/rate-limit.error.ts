/**
 * Custom errors cho queue workers — cho phép processor phân biệt loại lỗi và
 * quyết định retry strategy khác nhau.
 *
 * - RateLimitError: 429 từ platform → move job vào delayed (chờ Retry-After),
 *   không tính là failed attempt. Theo Stripe/Shopify pattern.
 * - NonRetryableError: lỗi không nên retry (vd: 401 unauthorized, 400 bad
 *   request, validation error) → fail ngay để vào DLQ.
 */

export class RateLimitError extends Error {
  /** Số giây cần chờ trước khi retry. Mặc định 60s. */
  public readonly retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds: number = 60) {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class NonRetryableError extends Error {
  public readonly httpStatus?: number;

  constructor(message: string, httpStatus?: number) {
    super(message);
    this.name = 'NonRetryableError';
    this.httpStatus = httpStatus;
  }
}
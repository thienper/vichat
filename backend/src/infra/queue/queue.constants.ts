/**
 * Queue infrastructure constants.
 *
 * Centralized queue names so producers (controllers/services) và consumers
 * (processors) không dùng string literal rải rác — đổi tên queue chỉ cần sửa 1 chỗ.
 */

/**
 * Queue tiếp nhận inbound webhook events từ FB/IG/Telegram/Zalo.
 * Worker: WebhookProcessor (xử lý async, retry với exponential backoff).
 * Trigger: FB/IG controller (thay vì `.catch()` inline cũ).
 */
export const WEBHOOK_INGEST_QUEUE = 'webhook-ingest';

/**
 * Queue gửi outbound messages qua platform API (FB/IG/Zalo/Telegram).
 * Worker: OutboundProcessor (outbox pattern — ghi DB 'pending' trước, enqueue, return ngay).
 * Trigger: InboxService.sendMessage (admin reply), AI L2 auto-reply, broadcast, scheduled.
 */
export const OUTBOUND_SEND_QUEUE = 'outbound-send';

/**
 * Job names cho OUTBOUND_SEND_QUEUE. Hiện chỉ 1 loại nhưng tách ra để dễ mở rộng
 * (vd: 'send-broadcast', 'send-ai-reply', 'send-scheduled') sau này.
 */
export const OUTBOUND_JOB = {
  SEND_MESSAGE: 'send-message',
  SEND_BROADCAST: 'send-broadcast',
  SEND_AI_REPLY: 'send-ai-reply',
  SEND_SCHEDULED: 'send-scheduled',
} as const;

/**
 * Job names cho WEBHOOK_INGEST_QUEUE.
 */
export const WEBHOOK_JOB = {
  PROCESS_FB_EVENT: 'process-fb-event',
  PROCESS_IG_EVENT: 'process-ig-event',
  PROCESS_TG_EVENT: 'process-tg-event',
  PROCESS_ZALO_EVENT: 'process-zalo-event',
} as const;

/**
 * Queue xử lý dịch tin nhắn đa ngôn ngữ qua DeepL API.
 * Worker: TranslationProcessor (xử lý micro-batch, rate limit retry, outbox handoff).
 * Trigger: Viewport lazy load (inbound) & Outbound translated send.
 */
export const MESSAGE_TRANSLATION_QUEUE = 'message-translation';

/**
 * Job names cho MESSAGE_TRANSLATION_QUEUE.
 */
export const TRANSLATION_JOB = {
  TRANSLATE_INBOUND_BATCH: 'translate-inbound-batch',
  TRANSLATE_OUTBOUND: 'translate-outbound',
} as const;

/**
 * Retry policy chuẩn cho mọi queue. Có thể override per-job nếu cần.
 *
 * 5 attempts với exponential backoff: 2s → 4s → 8s → 16s → 32s.
 * Tổng max delay ~62s trước khi vào DLQ.
 */
export const DEFAULT_JOB_OPTIONS = {
  attempts: 5,
  backoff: {
    type: 'exponential' as const,
    delay: 2000,
  },
  removeOnComplete: 1000, // Giữ 1000 jobs gần nhất cho debug
  removeOnFail: 5000,     // Giữ 5000 failed jobs cho audit
};

/**
 * Timeouts cho từng platform API call (AbortSignal.timeout).
 * Centralized để dễ tune theo production latency thực tế.
 */
export const PLATFORM_TIMEOUTS_MS = {
  FACEBOOK_GRAPH: 5_000,
  INSTAGRAM_GRAPH: 5_000,
  ZALO_OA: 10_000,
  TELEGRAM_GRAMJS: 30_000,
  LLM_PROVIDER: 15_000, // Gemini / OpenAI / Claude / DeepSeek
  WEBHOOK_HTTP_RESPONSE: 5_000, // Ack-first target
} as const;
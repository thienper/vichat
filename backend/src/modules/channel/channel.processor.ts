import { Processor, Process } from '@nestjs/bull';
import { Logger, Injectable, Optional, Inject, forwardRef } from '@nestjs/common';
import type { Job } from 'bull';
import {
  WEBHOOK_INGEST_QUEUE,
  WEBHOOK_JOB,
} from '../../infra/queue/queue.constants';
import { FbChannelBridge } from './fb-bridge/fb-channel.bridge';
import { IgChannelBridge } from './ig-bridge/ig-channel.bridge';
import { InboxService } from '../inbox/inbox.service';

/**
 * Phase 1 (Webhook Production Architecture): WebhookProcessor.
 *
 * Worker xử lý inbound webhook events từ Facebook/Instagram/Telegram/Zalo.
 * Thay thế flow inline `.catch()` trong FB/IG controllers (dễ mất message khi
 * server restart giữa chừng).
 *
 * Flow mới:
 * 1. FB/IG controller nhận HTTP POST → trả 200 ngay (Ack-first, Stripe pattern).
 * 2. Controller enqueue job vào webhook-ingest queue.
 * 3. Worker này dispatch sang FbBridgeService.handleIncomingWebhook() /
 *    IgBridgeService.handleIncomingWebhook() / InboxService.receiveInboundMessage()
 *    tùy jobName.
 * 4. Idempotency (tryReserveEventId) vẫn nằm trong service — DB transaction
 *    atomic, không cần thay đổi.
 *
 * Lợi ích:
 * - Server restart giữa xử lý → job còn trong Redis → worker khác (hoặc instance
 *   restart xong) sẽ retry. Không mất message.
 * - Retry tự động với exponential backoff (5 attempts).
 * - Concurrency control: WORKER_CONCURRENCY env (default 10).
 *
 * Dispatcher registration (Review F3): trước đây dùng `static dispatchers` Map +
 * `WEBHOOK_DISPATCHERS_INIT` factory provider. Provider đó KHÔNG được inject bởi
 * ai → NestJS skip instantiating → factory không chạy → dispatchers không register
 * → mọi job fail với "No dispatcher registered". Đã refactor sang DI thuần:
 * bridges inject qua constructor (Optional — không có platform đó = skip), map
 * lưu instance. Register trong constructor (sync, chạy trước Bull worker start).
 *
 * Phase 1.5 (Plan B — 4-platform consistency): Zalo + Telegram listener cũng
 * enqueue prepared payload vào webhook-ingest queue (trước đây xử lý sync trong
 * listener — risk mất message khi restart). Worker gọi inboxService.receiveInboundMessage
 * với payload listener đã chuẩn bị (echo detection, customer lookup, content parsing).
 */
@Injectable()
@Processor(WEBHOOK_INGEST_QUEUE)
export class WebhookProcessor {
  private readonly logger = new Logger(WebhookProcessor.name);

  /** Instance dispatchers map — populated in constructor, không dùng static. */
  private readonly dispatchers = new Map<string, (payload: any) => Promise<void>>();

  constructor(
    /**
     * Phase 1.5 (Plan B): Zalo + Telegram listener enqueue prepared payload
     * (đã parse msg, lookup customer, build content) → worker chỉ cần gọi
     * inboxService.receiveInboundMessage để lưu DB + trigger AI auto-reply.
     * forwardRef tránh circular dep giữa ChannelModule ↔ InboxModule.
     */
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    @Optional() private readonly fbChannelBridge?: FbChannelBridge,
    @Optional() private readonly igChannelBridge?: IgChannelBridge,
  ) {
    // Constructor (sync) chạy trước khi Bull bắt đầu consume → register sớm nhất có thể.
    // Tránh race: job từ Redis cũ (hoặc test) chạy trước khi dispatchers ready.
    if (this.fbChannelBridge) {
      this.dispatchers.set(
        WEBHOOK_JOB.PROCESS_FB_EVENT,
        async (payload) => { await this.fbChannelBridge!.handleIncomingWebhook(payload); },
      );
    }
    if (this.igChannelBridge) {
      this.dispatchers.set(
        WEBHOOK_JOB.PROCESS_IG_EVENT,
        async (payload) => { await this.igChannelBridge!.handleIncomingWebhook(payload); },
      );
    }
    // Zalo + Telegram: listener đã prep payload sẵn → worker gọi receiveInboundMessage
    // trực tiếp (trả về {conversation, message} | null — wrap về void cho dispatchers Map).
    this.dispatchers.set(
      WEBHOOK_JOB.PROCESS_ZALO_EVENT,
      async (payload) => { await this.inboxService.receiveInboundMessage(payload); },
    );
    this.dispatchers.set(
      WEBHOOK_JOB.PROCESS_TG_EVENT,
      async (payload) => { await this.inboxService.receiveInboundMessage(payload); },
    );
    this.logger.log(
      `[webhook-ingest] Registered ${this.dispatchers.size} dispatcher(s): ` +
      `${Array.from(this.dispatchers.keys()).join(', ') || '(none — chỉ enable nếu cần)'}`,
    );
  }

  @Process(WEBHOOK_JOB.PROCESS_FB_EVENT)
  async handleFbEvent(job: Job): Promise<void> {
    return this.runDispatch(job, WEBHOOK_JOB.PROCESS_FB_EVENT);
  }

  @Process(WEBHOOK_JOB.PROCESS_IG_EVENT)
  async handleIgEvent(job: Job): Promise<void> {
    return this.runDispatch(job, WEBHOOK_JOB.PROCESS_IG_EVENT);
  }

  @Process(WEBHOOK_JOB.PROCESS_ZALO_EVENT)
  async handleZaloEvent(job: Job): Promise<void> {
    return this.runDispatch(job, WEBHOOK_JOB.PROCESS_ZALO_EVENT);
  }

  @Process(WEBHOOK_JOB.PROCESS_TG_EVENT)
  async handleTelegramEvent(job: Job): Promise<void> {
    return this.runDispatch(job, WEBHOOK_JOB.PROCESS_TG_EVENT);
  }

  /**
   * Dispatch sang handler đã register. Nếu chưa register → throw để BullMQ retry.
   */
  private async runDispatch(job: Job, jobName: string): Promise<void> {
    const dispatcher = this.dispatchers.get(jobName);
    if (!dispatcher) {
      throw new Error(
        `No dispatcher registered for ${jobName}. ` +
        `Platform chưa được enable (check ENABLED_CHANNEL_PLATFORMS) hoặc chưa migrate sang webhook queue.`,
      );
    }
    await dispatcher(job.data);
  }
}

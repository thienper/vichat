import { Processor, Process, OnQueueFailed, InjectQueue } from '@nestjs/bull';
import { Logger, Injectable, forwardRef, Inject } from '@nestjs/common';
import type { Job, Queue } from 'bull';
import { PrismaService } from '../../infra/prisma.service';
import {
  OUTBOUND_SEND_QUEUE,
  OUTBOUND_JOB,
  DEFAULT_JOB_OPTIONS,
} from '../../infra/queue/queue.constants';
import { RateLimitError, NonRetryableError } from '../../infra/queue/rate-limit.error';
import { InboxGateway } from './inbox.gateway';
import { BridgeRegistry } from '../channel/contracts/bridge-registry.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';

/**
 * Phase 1 (Webhook Production Architecture): OutboundProcessor.
 *
 * Worker xử lý job `send-message` từ OUTBOUND_SEND_QUEUE. Thay thế flow inline
 * trong `InboxService.sendMessage` (gọi platform API sync, block HTTP response).
 *
 * Outbox pattern (đã đảo ngược từ code cũ):
 * 1. InboxService.sendMessage ghi Message(status='pending') → enqueue → return 202 ngay.
 * 2. Worker này đọc job → load channel + bridge → gọi bridge.sendMessage().
 * 3. Update Message.status='sent' hoặc 'failed' + emit WebSocket status event.
 *
 * Retry: BullMQ auto-retry 5 lần với exponential backoff (DEFAULT_JOB_OPTIONS).
 * - RateLimitError (Phase 2 fix): move job vào delayed queue với delay =
 *   `retryAfterSeconds * 1000` (từ platform's Retry-After header). KHÔNG tính
 *   là failed attempt — job sẽ retry khi delay hết mà không tốn attempt slot.
 *   Trước Phase 2: throw err → BullMQ dùng default 2s backoff → có thể spam
 *   platform khi Retry-After=60s.
 * - NonRetryableError: fail ngay → DLQ.
 * - Generic Error: retry cho tới khi hết attempts → DLQ.
 */
@Injectable()
@Processor(OUTBOUND_SEND_QUEUE)
export class OutboundProcessor {
  private readonly logger = new Logger(OutboundProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inboxGateway: InboxGateway,
    private readonly bridgeRegistry: BridgeRegistry,
    @Inject(forwardRef(() => RateLimitService))
    private readonly rateLimitService: RateLimitService,
  ) {}

  @Process(OUTBOUND_JOB.SEND_MESSAGE)
  async handleSendMessage(job: Job): Promise<void> {
    const { messageId, channelId, bridgeRecipientId, payload, tenantId } = job.data as {
      messageId: string;
      channelId: string;
      bridgeRecipientId: string;
      tenantId: string;
      payload: { content?: string; mediaUrl?: string };
    };

    // 1. Load channel + message từ DB.
    const [message, channel] = await Promise.all([
      this.prisma.message.findUnique({ where: { id: messageId } }),
      this.prisma.channel.findFirst({
        where: { id: channelId, tenantId },
      }),
    ]);

    if (!message || !channel) {
      // Message/channel bị xóa giữa chừng → không retry, log + skip.
      this.logger.warn(
        `[outbound-send] Job ${job.id}: messageId=${messageId} hoặc channelId=${channelId} không tồn tại. Bỏ qua.`,
      );
      return;
    }

    if (message.status === 'sent') {
      // Đã được xử lý bởi job khác (vd retry overlap) → skip idempotency.
      this.logger.debug(`[outbound-send] Job ${job.id}: message ${messageId} đã sent. Bỏ qua.`);
      return;
    }

    // 2. Lấy bridge từ registry (DI — ChannelModule exports BridgeRegistry).
    const bridge = this.bridgeRegistry.tryGet(channel.platform);

    if (!bridge) {
      // Platform chưa được đăng ký → non-retryable.
      throw new NonRetryableError(
        `Không tìm thấy bridge cho platform=${channel.platform}. Message sẽ fail ngay.`,
      );
    }

    // 3. Gọi bridge.sendMessage(). Review F4: bridge trả về { success, remoteId }
    //    thay vì boolean. remoteId được lưu vào Message.remoteId để dùng cho
    //    revokeMessage và dedup sau này.
    let sendResult: { success: boolean; remoteId?: string };
    try {
      sendResult = await bridge.sendMessage(channel, bridgeRecipientId, payload);
    } catch (err) {
      // Phân loại error để quyết định retry strategy.
      if (err instanceof RateLimitError) {
        // Phase 2 fix: respect Retry-After từ platform. Move job vào delayed
        // queue với delay = retryAfterSeconds * 1000 — BullMQ sẽ pick up lại
        // khi delay hết mà KHÔNG tính attempt (giữ nguyên attemptsMade).
        // Trước đây throw err → BullMQ dùng default backoff 2s → spam platform
        // khi Retry-After=60s.
        const delay = (err.retryAfterSeconds ?? 60) * 1000;
        this.logger.warn(
          `[outbound-send] Job ${job.id} bị rate-limit từ platform (Retry-After=${err.retryAfterSeconds}s). ` +
          `Move to delayed queue (${delay}ms). Attempt ${job.attemptsMade + 1} không tính.`,
        );
        try {
          // `moveToDelayed` + `token` are runtime fields on BullMQ Job (>= 3.x) but
          // @types/bull declarations don't expose them — cast `as any` for the
          // two specific operations.
          await (job as any).moveToDelayed(Date.now() + delay, (job as any).token);
          // Return — job đã được move, không throw (throw sẽ tính failed attempt).
          return;
        } catch (moveErr) {
          // Fallback nếu moveToDelayed fail (vd worker token stale): throw err
          // để BullMQ dùng default backoff. Vẫn retry được nhưng chậm hơn platform
          // cho phép — acceptable degraded path.
          this.logger.error(
            `[outbound-send] moveToDelayed failed for job ${job.id}, fallback to default backoff: ${(moveErr as Error).message}`,
          );
          throw err;
        }
      }
      if (err instanceof NonRetryableError) {
        // Lỗi không nên retry (401/403/400). Mark failed ngay rồi throw → DLQ.
        await this.markFailed(messageId, err.message);
        throw err;
      }
      // Generic Error → retry ngay (BullMQ exponential backoff).
      throw err;
    }

    // 4. Update status + emit WebSocket.
    if (sendResult.success) {
      await this.prisma.message.update({
        where: { id: messageId },
        data: {
          status: 'sent',
          error: null,
          // Lưu remoteId nếu bridge trả về — null nếu platform không trả.
          ...(sendResult.remoteId ? { remoteId: sendResult.remoteId } : {}),
        },
      });
      this.inboxGateway.emitMessageStatus(message.tenantId, {
        messageId,
        conversationId: message.conversationId,
        status: 'sent',
      });
      this.logger.log(
        `[outbound-send] Job ${job.id} ✓ sent message=${messageId} remoteId=${sendResult.remoteId ?? '(none)'} (attempt ${job.attemptsMade + 1}/${DEFAULT_JOB_OPTIONS.attempts})`,
      );
    } else {
      // Bridge trả success=false (không throw) → fail an toàn, retry tiếp.
      throw new Error(`Bridge trả về success=false khi gửi message ${messageId}`);
    }
  }

  /**
   * Worker xử lý broadcast: mỗi job = 1 recipient của campaign.
   * Phase 2B outbox pattern: thay sync pacing loop trong BroadcastService.executeCampaign.
   *
   * Luồng:
   * 1. Load recipient (skip nếu đã terminal state = idempotent).
   * 2. Load channel.
   * 3. Anti-ban check (RateLimitService.checkCanSend). Nếu denied → RateLimitError
   *    với retryAfterSeconds để worker delay + retry (không spam platform).
   * 4. bridge.sendMessage gửi 1 tin qua platform.
   * 5. Update recipient.status='sent' + tăng campaign sentCount.
   * 6. recordSent cho anti-ban.
   *
   * Error classification giống handleSendMessage: RateLimitError → moveToDelayed,
   * NonRetryableError → mark failed + DLQ.
   */
  @Process(OUTBOUND_JOB.SEND_BROADCAST)
  async handleSendBroadcast(job: Job): Promise<void> {
    const { recipientId, campaignId, tenantId, channelId, conversationId, content, mediaUrl } = job.data as {
      recipientId: string;
      campaignId: string;
      tenantId: string;
      channelId: string;
      conversationId: string;
      content?: string;
      mediaUrl?: string;
    };

    // 1. Idempotency: skip nếu recipient đã ở terminal state (sent/failed/skipped).
    const recipient = await this.prisma.broadcastRecipient.findUnique({
      where: { id: recipientId },
    });
    if (!recipient) {
      this.logger.warn(`[outbound-broadcast] Job ${job.id}: recipient ${recipientId} không tồn tại. Bỏ qua.`);
      return;
    }
    if (recipient.status !== 'enqueued') {
      this.logger.debug(
        `[outbound-broadcast] Job ${job.id}: recipient ${recipientId} đã ở status='${recipient.status}'. Bỏ qua (idempotent).`,
      );
      return;
    }

    const campaign = await this.prisma.broadcastCampaign.findUnique({ where: { id: campaignId } });
    if (!campaign || campaign.status === 'cancelled' || campaign.status === 'completed') {
      this.logger.warn(
        `[outbound-broadcast] Job ${job.id}: campaign ${campaignId} cancelled hoặc completed. Bỏ qua.`,
      );
      // Đánh dấu recipient 'skipped' để query 'pending'+'enqueued' count = 0.
      await this.prisma.broadcastRecipient.update({
        where: { id: recipientId },
        data: { status: 'skipped', errorMessage: 'Campaign đã bị huỷ / hoàn thành' },
      });
      return;
    }

    // 2. Anti-ban pacing — check NGAY worker để giãn cách theo rateLimitService.
    const antiBan = await this.rateLimitService.checkCanSend(tenantId, channelId || undefined);
    if (!antiBan.allowed) {
      // RateLimitError sẽ trigger moveToDelayed của `handleRateLimit` (Phase 2A6).
      // Worker không spam platform — đợi anti-ban window xong rồi retry.
      // AntiBanCheckResult chỉ có allowed/reason — default 60s cho anti-ban.
      throw new RateLimitError(`Broadcast anti-ban: ${antiBan.reason}`, 60);
    }

    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });
    if (!channel) {
      await this.markRecipientFailed(recipientId, campaignId, `Channel ${channelId} không tồn tại`);
      throw new NonRetryableError(`Channel ${channelId} không tồn tại.`);
    }

    const bridge = this.bridgeRegistry.tryGet(channel.platform);
    if (!bridge) {
      await this.markRecipientFailed(recipientId, campaignId, `Không có bridge cho platform=${channel.platform}`);
      throw new NonRetryableError(`No bridge for platform=${channel.platform}`);
    }

    // 3. Gọi bridge.sendMessage với conversationId làm threadId (broad side).
    try {
      const result = await bridge.sendMessage(channel, conversationId, { content, mediaUrl });

      if (result.success) {
        await this.prisma.broadcastRecipient.update({
          where: { id: recipientId },
          data: { status: 'sent', sentAt: new Date() },
        });
        await this.prisma.broadcastCampaign.update({
          where: { id: campaignId },
          data: { sentCount: { increment: 1 } },
        });
        this.rateLimitService.recordSent(channelId);
        this.logger.log(
          `[outbound-broadcast] Job ${job.id} ✓ recipient=${recipientId} (campaign=${campaignId})`,
        );
      } else {
        // Bridge trả success=false (không throw) → retry tiếp.
        throw new Error(`Bridge trả success=false khi broadcast tới conversation ${conversationId}`);
      }
    } catch (err) {
      // Phân loại error giống handleSendMessage (Phase 2A6).
      if (err instanceof RateLimitError) {
        // Move job to delayed (Retry-After) — không tốn attempt slot.
        const delay = (err.retryAfterSeconds ?? 60) * 1000;
        this.logger.warn(
          `[outbound-broadcast] Job ${job.id} rate-limited: ${err.message}. Move delayed ${delay}ms.`,
        );
        try {
          await (job as any).moveToDelayed(Date.now() + delay, (job as any).token);
          return;
        } catch (moveErr) {
          this.logger.error(
            `[outbound-broadcast] moveToDelayed failed for job ${job.id}: ${(moveErr as Error).message}. Fallback throw.`,
          );
          throw err;
        }
      }
      if (err instanceof NonRetryableError) {
        await this.markRecipientFailed(recipientId, campaignId, err.message);
        throw err;
      }
      // Generic Error → KHÔNG mark failed ở đây (review F-Phase2-2).
      // Marking status='failed' trước retry sẽ phá idempotency check ở L173
      // (recipient.status !== 'enqueued' → return skip), retry trở thành no-op.
      // Chỉ set 'failed' khi: (a) NonRetryableError path trên; (b) @OnQueueFailed
      // hook khi exhausted attempts. Transient errors (timeout, 5xx, network blip)
      // được BullMQ exponential backoff xử lý tự nhiên.
      this.logger.warn(
        `[outbound-broadcast] Job ${job.id} transient error: ${err.message}. ` +
        `Throw để BullMQ retry (attempt ${job.attemptsMade + 1}/${DEFAULT_JOB_OPTIONS.attempts}).`,
      );
      throw err;
    }
  }

  /**
   * Mark broadcast recipient failed + tăng campaign failedCount.
   * Public để test không cần qua full job flow.
   */
  private async markRecipientFailed(recipientId: string, campaignId: string, errorMessage: string): Promise<void> {
    await this.prisma.broadcastRecipient.update({
      where: { id: recipientId },
      data: { status: 'failed', errorMessage: errorMessage.slice(0, 500) },
    });
    await this.prisma.broadcastCampaign.update({
      where: { id: campaignId },
      data: { failedCount: { increment: 1 } },
    });
  }

  /**
   * Worker xử lý scheduled message đến hạn. Phase 2B outbox pattern.
   *
   * Khác với handleSendBroadcast:
   * - Không anti-ban pacing (scheduled thường ít concurrent).
   * - Sau khi send OK: update scheduledMessage.lastSentAt + tạo next run (REPEAT)
   *   hoặc status='SENT' (ONCE) + failureReason nếu fail.
   * - jobId stable per run → BullMQ idempotent khi cron tick re-enqueue.
   *
   * Flow:
   * 1. Load scheduledMessage (skip nếu status != 'PENDING' → idempotent).
   * 2. Load conversation.
   * 3. Resolve channelId từ conversation.
   * 4. bridge.sendMessage.
   * 5. On success: update scheduledMessage (next run for REPEAT, status='SENT' for ONCE).
   * 6. Emit WS event cho FE.
   */
  @Process(OUTBOUND_JOB.SEND_SCHEDULED)
  async handleSendScheduled(job: Job): Promise<void> {
    const { scheduledMessageId, tenantId, conversationId, scheduledAtEpochMs } = job.data as {
      scheduledMessageId: string;
      tenantId: string;
      conversationId: string;
      scheduledAtEpochMs: number;
    };

    const scheduledMessage = await this.prisma.scheduledMessage.findUnique({
      where: { id: scheduledMessageId },
    });
    if (!scheduledMessage) {
      this.logger.warn(`[outbound-scheduled] Job ${job.id}: scheduledMessage ${scheduledMessageId} không tồn tại.`);
      return;
    }
    if (scheduledMessage.status !== 'PENDING') {
      // Idempotent: scheduledMessage đã được handle bởi job khác (vd retry overlap,
      // user đã cancel) → skip.
      this.logger.debug(
        `[outbound-scheduled] Job ${job.id}: scheduledMessage ${scheduledMessageId} status='${scheduledMessage.status}'. Bỏ qua.`,
      );
      return;
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation || conversation.tenantId !== tenantId) {
      await this.markScheduledFailed(scheduledMessageId, 'Không tìm thấy cuộc hội thoại');
      throw new NonRetryableError(`Conversation ${conversationId} không tồn tại.`);
    }
    if (conversation.isDeleted) {
      await this.markScheduledFailed(scheduledMessageId, 'Cuộc hội thoại đã bị xóa');
      throw new NonRetryableError(`Conversation ${conversationId} đã bị xóa.`);
    }

    const channel = await this.prisma.channel.findFirst({
      where: { id: conversation.channelId, tenantId },
    });
    if (!channel) {
      await this.markScheduledFailed(scheduledMessageId, `Channel ${conversation.channelId} không tồn tại`);
      throw new NonRetryableError(`Channel không tồn tại.`);
    }

    const bridge = this.bridgeRegistry.tryGet(channel.platform);
    if (!bridge) {
      await this.markScheduledFailed(scheduledMessageId, `Không có bridge cho platform=${channel.platform}`);
      throw new NonRetryableError(`No bridge for platform=${channel.platform}`);
    }

    try {
      const result = await bridge.sendMessage(channel, conversationId, {
        content: scheduledMessage.text || undefined,
        mediaUrl: scheduledMessage.mediaUrl || undefined,
      });

      if (result.success) {
        // Update scheduledMessage + tính next run cho REPEAT.
        await this.advanceScheduledMessage(
          scheduledMessageId,
          scheduledMessage,
          new Date(scheduledAtEpochMs),
        );
        this.inboxGateway.emitScheduledMessageSent(tenantId, {
          conversationId,
          scheduledMessageId,
        });
        this.logger.log(
          `[outbound-scheduled] Job ${job.id} ✓ scheduledMessage=${scheduledMessageId} remoteId=${result.remoteId ?? '(none)'}`,
        );
      } else {
        throw new Error(`Bridge trả success=false khi gửi scheduled message tới conversation ${conversationId}`);
      }
    } catch (err) {
      if (err instanceof RateLimitError) {
        const delay = (err.retryAfterSeconds ?? 60) * 1000;
        this.logger.warn(
          `[outbound-scheduled] Job ${job.id} rate-limited: ${err.message}. Move delayed ${delay}ms.`,
        );
        try {
          await (job as any).moveToDelayed(Date.now() + delay, (job as any).token);
          return;
        } catch (moveErr) {
          this.logger.error(
            `[outbound-scheduled] moveToDelayed failed for job ${job.id}: ${(moveErr as Error).message}. Fallback throw.`,
          );
          throw err;
        }
      }
      if (err instanceof NonRetryableError) {
        await this.markScheduledFailed(scheduledMessageId, err.message);
        throw err;
      }
      // Generic Error → KHÔNG mark failed (review F-Phase2-2). Marking trước retry
      // phá idempotency check ở L323 (scheduledMessage.status !== 'PENDING' → skip).
      // Chỉ set 'FAILED' khi NonRetryableError (trên) hoặc @OnQueueFailed hook khi
      // exhausted attempts. Transient errors để BullMQ exponential backoff xử lý.
      this.logger.warn(
        `[outbound-scheduled] Job ${job.id} transient error: ${err.message}. ` +
        `Throw để BullMQ retry (attempt ${job.attemptsMade + 1}/${DEFAULT_JOB_OPTIONS.attempts}).`,
      );
      throw err;
    }
  }

  /**
   * Tính next run cho REPEAT message. Sync với logic cũ trong scheduled-message.service.ts.
   * Phase 2B: chuyển từ service sang worker vì chỉ worker mới biết next run khi xử lý xong.
   */
  private async advanceScheduledMessage(
    scheduledMessageId: string,
    scheduledMessage: { id: string; scheduledAt: Date; repeatType: string },
    sentAt: Date,
  ): Promise<void> {
    const nextDate = this.calculateNextRunTime(
      new Date(scheduledMessage.scheduledAt),
      scheduledMessage.repeatType,
    );
    if (nextDate && scheduledMessage.repeatType !== 'ONCE') {
      await this.prisma.scheduledMessage.update({
        where: { id: scheduledMessageId },
        data: {
          lastSentAt: sentAt,
          scheduledAt: nextDate,
          status: 'PENDING',
        },
      });
    } else {
      await this.prisma.scheduledMessage.update({
        where: { id: scheduledMessageId },
        data: {
          lastSentAt: sentAt,
          status: 'SENT',
        },
      });
    }
  }

  private calculateNextRunTime(currentScheduledAt: Date, repeatType: string): Date | null {
    const next = new Date(currentScheduledAt);
    if (repeatType === 'DAILY') {
      next.setDate(next.getDate() + 1);
      return next;
    }
    if (repeatType === 'WEEKLY') {
      next.setDate(next.getDate() + 7);
      return next;
    }
    if (repeatType === 'MONTHLY') {
      next.setMonth(next.getMonth() + 1);
      return next;
    }
    return null;
  }

  private async markScheduledFailed(scheduledMessageId: string, errorMessage: string): Promise<void> {
    await this.prisma.scheduledMessage.update({
      where: { id: scheduledMessageId },
      data: { status: 'FAILED', failureReason: errorMessage.slice(0, 500) },
    });
  }

  /**
   * Mark message as failed (không retry được nữa). Gọi từ DLQ hoặc NonRetryableError path.
   */
  private async markFailed(messageId: string, errorMessage: string): Promise<void> {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) return;
    await this.prisma.message.update({
      where: { id: messageId },
      data: { status: 'failed', error: errorMessage.slice(0, 500) },
    });
    this.inboxGateway.emitMessageStatus(message.tenantId, {
      messageId,
      conversationId: message.conversationId,
      status: 'failed',
      error: errorMessage,
    });
  }

  /**
   * Hook khi job fail hoàn toàn (sau hết attempts). Move vào DLQ — alert ops
   * qua NotificationService (chưa wire ở Phase 1, sẽ làm Phase 2).
   *
   * Fix F8: wrap markFailed trong try/catch — nếu DB cũng lỗi lúc này thì
   * log noise nhưng không để exception thoát ra ngoài Bull worker (có thể
   * gây terminate worker pool tuỳ version).
   * Fix F10: apply .slice(0, 500) cho error message (đồng bộ với markFailed).
   */
  @OnQueueFailed()
  async onFailed(job: Job, err: Error): Promise<void> {
    if (job.attemptsMade >= (DEFAULT_JOB_OPTIONS.attempts ?? 5)) {
      const { messageId } = job.data as { messageId: string };
      const errorMessage = `Đã retry ${job.attemptsMade} lần thất bại: ${err.message}`.slice(0, 500);
      try {
        await this.markFailed(messageId, errorMessage);
      } catch (markErr) {
        this.logger.error(
          `[outbound-send] Failed to mark DLQ message as failed (msgId=${messageId}): ${(markErr as Error).message}`,
        );
      }
      this.logger.error(
        `[outbound-send] Job ${job.id} → DLQ sau ${job.attemptsMade} attempts: ${err.message}`,
      );
    }
  }
}
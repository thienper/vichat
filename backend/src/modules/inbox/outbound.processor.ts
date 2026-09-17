import { Processor, Process, OnQueueFailed, InjectQueue } from '@nestjs/bull';
import { Logger, Injectable } from '@nestjs/common';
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
 * - RateLimitError: move vào delayed (Retry-After), không tính attempt.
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
        // 429: BullMQ sẽ retry với exponential backoff (đã config).
        // Throw để BullMQ tự quản lý delay — không cần moveToDelayed manual.
        this.logger.warn(
          `[outbound-send] Job ${job.id} bị 429 từ platform. Sẽ retry sau backoff (Retry-After=${err.retryAfterSeconds}s).`,
        );
        throw err;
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
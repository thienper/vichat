import { Process, Processor, OnQueueFailed } from '@nestjs/bull';
import { Inject, forwardRef, Logger } from '@nestjs/common';
import { Job, Queue } from 'bull';
import { InjectQueue } from '@nestjs/bull';
import { PrismaService } from '../../infra/prisma.service';
import { DeepLTranslationProvider } from './deepl-translation.provider';
import { TranslationService } from './translation.service';
import {
  MESSAGE_TRANSLATION_QUEUE,
  OUTBOUND_SEND_QUEUE,
  OUTBOUND_JOB,
  TRANSLATION_JOB,
} from '../../infra/queue/queue.constants';
import { InboxGateway } from '../inbox/inbox.gateway';
import { TranslationStatus } from '@prisma/client';

export interface TranslateInboundBatchJobData {
  tenantId: string;
  conversationId: string;
  customerId?: string;
  messageId: string;
  targetLanguage: string;
  text: string;
  sourceContentHash: string;
  profileVersion: number;
}

export interface TranslateOutboundJobData {
  tenantId: string;
  conversationId: string;
  messageId: string;
  originalContent: string;
  targetLanguage: string;
}

@Processor(MESSAGE_TRANSLATION_QUEUE)
export class TranslationProcessor {
  private readonly logger = new Logger(TranslationProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly deeplProvider: DeepLTranslationProvider,
    private readonly translationService: TranslationService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    @InjectQueue(OUTBOUND_SEND_QUEUE)
    private readonly outboundQueue: Queue,
  ) {}

  /**
   * Worker xử lý dịch tin nhắn inbound dạng batch.
   */
  @Process(TRANSLATION_JOB.TRANSLATE_INBOUND_BATCH)
  async handleInboundBatch(job: Job<TranslateInboundBatchJobData>): Promise<void> {
    const {
      tenantId,
      conversationId,
      customerId,
      messageId,
      targetLanguage,
      text,
      sourceContentHash,
      profileVersion,
    } = job.data;

    // 1. Kiểm tra cache lần nữa trước khi gọi provider
    const existing = await this.prisma.messageTranslation.findUnique({
      where: {
        messageId_targetLanguage_sourceContentHash_translationProfileVersion: {
          messageId,
          targetLanguage,
          sourceContentHash,
          translationProfileVersion: profileVersion || 1,
        },
      },
    });

    if (existing && existing.status === TranslationStatus.COMPLETED) {
      return;
    }

    try {
      // 2. Cập nhật trạng thái PROCESSING
      await this.prisma.messageTranslation.updateMany({
        where: {
          messageId,
          targetLanguage,
          sourceContentHash,
          translationProfileVersion: profileVersion || 1,
        },
        data: {
          status: TranslationStatus.PROCESSING,
          attemptCount: { increment: 1 },
        },
      });

      // 3. Gọi DeepL API qua Provider
      const result = await this.deeplProvider.translate([text], targetLanguage);
      const translated = result.translations[0];

      if (!translated) {
        throw new Error('DeepL returned empty translation');
      }

      const detectedSource = (translated.detectedSourceLanguage || '').toUpperCase();
      const isSourceVietnamese = detectedSource === 'VI' || detectedSource === targetLanguage.toUpperCase();

      if (isSourceVietnamese) {
        // Tin nhắn vốn là tiếng Việt hoặc trùng ngôn ngữ đích -> Đánh dấu SKIPPED để UI giữ nguyên
        const updated = await this.prisma.messageTranslation.update({
          where: {
            messageId_targetLanguage_sourceContentHash_translationProfileVersion: {
              messageId,
              targetLanguage,
              sourceContentHash,
              translationProfileVersion: profileVersion || 1,
            },
          },
          data: {
            status: TranslationStatus.SKIPPED,
            detectedSourceLanguage: detectedSource,
            translatedContent: null,
            translatedAt: new Date(),
            errorCode: null,
          },
        });

        this.inboxGateway.emitMessageTranslationUpdated(tenantId, {
          conversationId,
          messageId,
          translation: {
            id: updated.id,
            targetLanguage: updated.targetLanguage,
            detectedSourceLanguage: detectedSource,
            translatedContent: null,
            status: updated.status,
            errorCode: null,
          },
        });

        if (customerId) {
          await this.translationService.updateCustomerLanguageEvidence(
            customerId,
            'VI',
            text,
          );
        }
        return;
      }

      // 4. Lưu bản dịch COMPLETED vào DB
      const updated = await this.prisma.messageTranslation.update({
        where: {
          messageId_targetLanguage_sourceContentHash_translationProfileVersion: {
            messageId,
            targetLanguage,
            sourceContentHash,
            translationProfileVersion: profileVersion || 1,
          },
        },
        data: {
          status: TranslationStatus.COMPLETED,
          translatedContent: translated.text,
          detectedSourceLanguage: translated.detectedSourceLanguage,
          billedCharacters: translated.billedCharacters,
          translatedAt: new Date(),
          errorCode: null,
        },
      });

      // 5. Gửi WebSocket realtime tới client
      this.inboxGateway.emitMessageTranslationUpdated(tenantId, {
        conversationId,
        messageId,
        translation: {
          id: updated.id,
          targetLanguage: updated.targetLanguage,
          detectedSourceLanguage: updated.detectedSourceLanguage,
          translatedContent: updated.translatedContent,
          status: updated.status,
          errorCode: null,
        },
      });

      // 6. Ghi nhận evidence ngôn ngữ cho khách hàng (Phase 2)
      if (customerId && translated.detectedSourceLanguage) {
        await this.translationService.updateCustomerLanguageEvidence(
          customerId,
          translated.detectedSourceLanguage,
          text,
        );
      }
    } catch (err: any) {
      const isLastAttempt = job.attemptsMade >= (job.opts.attempts || 3) - 1;
      const finalStatus = isLastAttempt
        ? TranslationStatus.FINAL_FAILED
        : TranslationStatus.RETRYABLE_FAILED;

      const errorCode = err?.kind || err?.status ? String(err.status) : 'TRANSLATION_ERROR';

      this.logger.error(
        `Failed translation for message ${messageId} (attempt ${job.attemptsMade + 1}): ${err.message}`,
      );

      await this.prisma.messageTranslation.updateMany({
        where: {
          messageId,
          targetLanguage,
          sourceContentHash,
          translationProfileVersion: profileVersion || 1,
        },
        data: {
          status: finalStatus,
          errorCode,
        },
      });

      // Báo trạng thái lỗi về UI để hiển thị nút Retry
      this.inboxGateway.emitMessageTranslationUpdated(tenantId, {
        conversationId,
        messageId,
        translation: {
          targetLanguage,
          status: finalStatus,
          errorCode,
        },
      });

      throw err; // Ném lỗi để BullMQ kích hoạt retry nếu còn attempt
    }
  }

  /**
   * Worker xử lý dịch tin nhắn outbound trước khi gửi ra nền tảng.
   * Gửi bản dịch: chỉ enqueue outbound-send sau khi dịch thành công.
   */
  @Process(TRANSLATION_JOB.TRANSLATE_OUTBOUND)
  async handleOutboundTranslation(job: Job<TranslateOutboundJobData>): Promise<void> {
    const { tenantId, conversationId, messageId, originalContent, targetLanguage } = job.data;

    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      this.logger.warn(`Message ${messageId} not found for outbound translation`);
      return;
    }

    try {
      // 1. Gọi dịch DeepL từ tiếng Việt sang ngôn ngữ đích của khách
      const result = await this.deeplProvider.translate([originalContent], targetLanguage, 'VI');
      const translated = result.translations[0];

      if (!translated) {
        throw new Error('DeepL returned empty translation for outbound message');
      }

      // 2. Cập nhật Message với nội dung đã dịch
      await this.prisma.message.update({
        where: { id: messageId },
        data: {
          content: translated.text,
          outboundTranslationStatus: 'COMPLETED',
        },
      });

      // 3. Đẩy vào OUTBOUND_SEND_QUEUE để bridge gửi ra nền tảng
      await this.outboundQueue.add(OUTBOUND_JOB.SEND_MESSAGE, {
        messageId,
        tenantId,
      });

      // 4. Báo qua WebSocket để cập nhật UI
      this.inboxGateway.emitMessageTranslationUpdated(tenantId, {
        conversationId,
        messageId,
        translation: {
          targetLanguage,
          translatedContent: translated.text,
          status: 'COMPLETED',
        },
      });
    } catch (err: any) {
      this.logger.error(`Outbound translation failed for message ${messageId}: ${err.message}`);

      // Ghi nhận trạng thái thất bại — TUYỆT ĐỐI không gửi âm thầm nội dung tiếng Việt
      await this.prisma.message.update({
        where: { id: messageId },
        data: {
          outboundTranslationStatus: 'FAILED',
          status: 'failed',
          error: `Dịch thất bại: ${err.message}`,
        },
      });

      this.inboxGateway.emitMessageTranslationUpdated(tenantId, {
        conversationId,
        messageId,
        translation: {
          targetLanguage,
          status: 'FAILED',
          errorCode: 'OUTBOUND_TRANSLATION_FAILED',
        },
      });

      throw err;
    }
  }

  @OnQueueFailed()
  onFailed(job: Job, err: Error): void {
    this.logger.error(`Job ${job.id} on queue ${MESSAGE_TRANSLATION_QUEUE} failed permanently: ${err.message}`);
  }
}

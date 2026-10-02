import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { Queue } from 'bull';
import { InjectQueue } from '@nestjs/bull';
import { PrismaService } from '../../infra/prisma.service';
import { DeepLTranslationProvider } from './deepl-translation.provider';
import {
  MESSAGE_TRANSLATION_QUEUE,
  TRANSLATION_JOB,
} from '../../infra/queue/queue.constants';
import {
  CreateTranslationJobsDto,
} from './dto/create-translation-jobs.dto';
import {
  CreateTranslationJobsResponseDto,
  TranslationJobItemResultDto,
} from './dto/translation-response.dto';
import { PreviewTranslationDto } from './dto/preview-translation.dto';
import { TranslationStatus } from '@prisma/client';

export interface ActorScope {
  id: string;
  tenantId: string;
  role: 'orgadmin' | 'manager' | 'staff';
}

export type AccessibleChannelIds = string[] | null;

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly deeplProvider: DeepLTranslationProvider,
    @InjectQueue(MESSAGE_TRANSLATION_QUEUE)
    private readonly translationQueue: Queue,
  ) {}

  /**
   * Tính SHA256 hash của nội dung tin nhắn để làm sourceContentHash.
   */
  computeContentHash(content: string): string {
    return crypto.createHash('sha256').update(content.trim()).digest('hex');
  }

  /**
   * Tạo batch translation jobs cho các tin nhắn trong viewport.
   * Client chỉ gửi messageIds; backend tự phân quyền và lấy text từ DB để tránh lạm dụng.
   */
  async createTranslationJobs(
    tenantId: string,
    conversationId: string,
    dto: CreateTranslationJobsDto,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<CreateTranslationJobsResponseDto> {
    const { messageIds, targetLanguage } = dto;

    if (!messageIds || messageIds.length === 0) {
      return { results: [] };
    }

    // 1. Phân quyền truy cập hội thoại
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId, isDeleted: false },
      include: {
        customer: {
          select: {
            id: true,
            preferredLanguage: true,
            autoDetectedLanguage: true,
            languageSource: true,
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    if (actor && actor.role === 'staff' && conversation.assignedUserId && conversation.assignedUserId !== actor.id) {
      throw new ForbiddenException('Bạn không được phân công phụ trách cuộc hội thoại này');
    }

    if (accessibleChannelIds && accessibleChannelIds.length > 0 && !accessibleChannelIds.includes(conversation.channelId)) {
      throw new ForbiddenException('Bạn không có quyền truy cập kênh này');
    }

    // 2. Lấy các Message hợp lệ từ DB theo messageIds
    const messages = await this.prisma.message.findMany({
      where: {
        id: { in: messageIds },
        conversationId,
        tenantId,
        direction: 'inbound',
        contentType: 'text',
        isRevoked: false,
      },
      include: {
        translations: {
          where: { targetLanguage },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    // QUY TẮC:
    // 1. Khách hàng chưa xác định được ngôn ngữ chính -> GIỮ NGUYÊN, KHÔNG DỊCH
    // 2. Khách hàng sử dụng hoặc tự nhận diện là tiếng Việt (VI) -> GIỮ NGUYÊN, KHÔNG DỊCH
    const customerLang = (
      conversation.customer?.preferredLanguage ||
      (conversation.customer?.languageSource !== 'UNKNOWN'
        ? conversation.customer?.autoDetectedLanguage
        : null)
    )?.toUpperCase();

    const isIdentifiedForeignCustomer = Boolean(customerLang && customerLang !== 'VI');

    if (!isIdentifiedForeignCustomer) {
      return {
        results: messages.map((m) => ({
          messageId: m.id,
          status: 'SKIPPED',
          translation: null,
        })),
      };
    }

    const results: TranslationJobItemResultDto[] = [];
    const isCustomerAlreadyVietnamese = customerLang === 'VI' && targetLanguage.toUpperCase() === 'VI';

    for (const msg of messages) {
      const content = msg.content?.trim();
      if (!content) {
        results.push({ messageId: msg.id, status: 'SKIPPED', translation: null });
        continue;
      }

      const existingTranslation = msg.translations[0];
      const sourceHash = this.computeContentHash(content);

      // Nếu đã có bản dịch COMPLETED với cùng sourceHash -> cache hit!
      if (
        existingTranslation &&
        existingTranslation.sourceContentHash === sourceHash &&
        existingTranslation.status === TranslationStatus.COMPLETED
      ) {
        results.push({
          messageId: msg.id,
          status: 'COMPLETED',
          translation: {
            id: existingTranslation.id,
            messageId: msg.id,
            targetLanguage: existingTranslation.targetLanguage,
            detectedSourceLanguage: existingTranslation.detectedSourceLanguage,
            translatedContent: existingTranslation.translatedContent,
            status: existingTranslation.status,
            errorCode: existingTranslation.errorCode,
            createdAt: existingTranslation.createdAt,
          },
        });
        continue;
      }

      // Khách đã xác nhận tiếng Việt -> không cần dịch sang tiếng Việt (tiết kiệm chi phí)
      if (isCustomerAlreadyVietnamese) {
        results.push({ messageId: msg.id, status: 'SKIPPED', translation: null });
        continue;
      }

      // Upsert record MessageTranslation sang trạng thái PENDING
      const translation = await this.prisma.messageTranslation.upsert({
        where: {
          messageId_targetLanguage_sourceContentHash_translationProfileVersion: {
            messageId: msg.id,
            targetLanguage,
            sourceContentHash: sourceHash,
            translationProfileVersion: 1,
          },
        },
        create: {
          tenantId,
          messageId: msg.id,
          targetLanguage,
          sourceContentHash: sourceHash,
          translationProfileVersion: 1,
          status: TranslationStatus.PENDING,
        },
        update: {
          status: TranslationStatus.PENDING,
          errorCode: null,
          attemptCount: 0,
        },
      });

      // Enqueue job vào BullMQ với jobId idempotent
      const jobId = `translation:${msg.id}:${targetLanguage}:${sourceHash}:1`;
      try {
        const existingJob = await this.translationQueue.getJob(jobId);
        if (existingJob) {
          const state = await existingJob.getState();
          if (state === 'failed' || state === 'completed') {
            await existingJob.remove();
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not clean existing job ${jobId}: ${err?.message}`);
      }
      await this.translationQueue.add(
        TRANSLATION_JOB.TRANSLATE_INBOUND_BATCH,
        {
          tenantId,
          conversationId,
          customerId: conversation.customerId,
          messageId: msg.id,
          targetLanguage,
          text: content,
          sourceContentHash: sourceHash,
          profileVersion: 1,
        },
        {
          jobId,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 1000,
          removeOnFail: 5000,
        },
      );

      results.push({
        messageId: msg.id,
        status: 'PENDING',
        translation: {
          id: translation.id,
          messageId: msg.id,
          targetLanguage: translation.targetLanguage,
          detectedSourceLanguage: translation.detectedSourceLanguage,
          translatedContent: translation.translatedContent,
          status: translation.status,
          errorCode: translation.errorCode,
          createdAt: translation.createdAt,
        },
      });
    }

    return { results };
  }

  /**
   * Xem trước bản dịch cho tin outbound mà nhân viên đang soạn.
   */
  async previewTranslation(dto: PreviewTranslationDto): Promise<{
    translatedText: string;
    detectedSourceLanguage?: string;
  }> {
    const result = await this.deeplProvider.translate(
      [dto.text],
      dto.targetLanguage,
      dto.sourceLanguage,
    );

    const first = result.translations[0];
    return {
      translatedText: first?.text || dto.text,
      detectedSourceLanguage: first?.detectedSourceLanguage,
    };
  }


  /**
   * Cập nhật hồ sơ ngôn ngữ tự động (Phase 2):
   * - Chỉ nâng preferredLanguage AUTO sau ít nhất 2–3 tin đủ dài cho cùng kết quả.
   * - MANUAL có ưu tiên tuyệt đối; auto detection không được ghi đè.
   *
   * Lưu ý: Caller (autoDetectCustomerLanguage) đã filter tin quá ngắn / không ngữ nghĩa.
   * Method này không cần filter lại.
   */
  async updateCustomerLanguageEvidence(
    customerId: string,
    detectedLang: string,
    messageText: string,
  ): Promise<void> {
    if (!customerId || !detectedLang) return;

    try {
      const customer = await this.prisma.customer.findUnique({
        where: { id: customerId },
        select: {
          id: true,
          preferredLanguage: true,
          autoDetectedLanguage: true,
          languageSource: true,
          languageEvidenceCount: true,
        },
      });

      if (!customer) return;

      // Không ghi đè nếu nhân viên đã chốt MANUAL
      if (customer.languageSource === 'MANUAL') {
        return;
      }

      const normalizedDetected = detectedLang.toUpperCase();
      const currentEvidenceCount = (customer.languageEvidenceCount || 0) + 1;

      // Cùng ngôn ngữ đã nhận diện lần trước
      const isConsistent = customer.autoDetectedLanguage === normalizedDetected;
      const newEvidenceCount = isConsistent ? currentEvidenceCount : 1;

      // Nâng preferredLanguage nếu có ít nhất 2 tin nhắn nhất quán
      const shouldPromoteToPreferred = newEvidenceCount >= 2;

      await this.prisma.customer.update({
        where: { id: customerId },
        data: {
          autoDetectedLanguage: normalizedDetected,
          languageEvidenceCount: newEvidenceCount,
          languageDetectedAt: new Date(),
          ...(shouldPromoteToPreferred
            ? {
                preferredLanguage: normalizedDetected,
                languageSource: 'AUTO',
                languageConfidence: 0.9,
              }
            : normalizedDetected !== 'VI'
              ? {
                  // Ngôn ngữ nước ngoài chưa đủ evidence (< 2 tin nhất quán)
                  // → đánh dấu AUTO_DETECTING để frontend hiển thị trạng thái phù hợp
                  // và hệ thống biết cần tiếp tục nhận diện thêm.
                  languageSource: 'AUTO_DETECTING',
                  languageConfidence: 0.5,
                }
              : {
                  // Tiếng Việt (ngôn ngữ mặc định/nội địa): KHÔNG đánh dấu AUTO_DETECTING.
                  // Giữ nguyên languageSource hiện tại (UNKNOWN) để:
                  //   - Tránh hiển thị trạng thái "Đang xác nhận" cho khách Việt
                  //   - autoDetectCustomerLanguage() vẫn tiếp tục chạy trên tin tiếp theo
                  //     (UNKNOWN không bị short-circuit) cho đến khi promote sang AUTO.
                }),
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to update customer language evidence for ${customerId}:`, err);
    }
  }
}

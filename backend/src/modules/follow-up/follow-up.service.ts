import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateFollowUpRuleDto } from './dto/create-follow-up-rule.dto';
import { UpdateFollowUpRuleDto } from './dto/update-follow-up-rule.dto';
import { FollowUpRule } from '@prisma/client';
import { InboxService } from '../inbox/inbox.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';
import { VariantPicker, sanitizeVariantList } from '../ai/message-variants/message-variants.util';

/** Làm sạch `variants` của từng bước trước khi lưu vào cột JSON `steps`. */
function sanitizeSteps<T extends { variants?: string[] }>(steps: T[]): T[] {
  return steps.map((s) => ({ ...s, variants: sanitizeVariantList(s.variants) }));
}

@Injectable()
export class FollowUpService {
  private readonly logger = new Logger(FollowUpService.name);
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    private readonly rateLimitService: RateLimitService,
  ) {}

  /**
   * Tạo quy tắc follow-up tự động mới
   */
  async createRule(
    tenantId: string,
    userId: string,
    dto: CreateFollowUpRuleDto,
  ): Promise<FollowUpRule> {
    const stepsData = dto.steps && dto.steps.length > 0
      ? sanitizeSteps(dto.steps)
      : [
          {
            stepNumber: 1,
            delayHours: dto.delayHours || 24,
            content:
              dto.messageTemplate ||
              'Dạ shop chào {ten} ạ, shop thấy mình đang quan tâm sản phẩm mà chưa thấy phản hồi. Không biết shop có thể hỗ trợ thêm gì cho mình không ạ?',
          },
        ];

    const rule = await this.prisma.followUpRule.create({
      data: {
        tenantId,
        name: dto.name,
        condition: dto.condition || 'no_reply',
        delayHours: dto.delayHours || 24,
        maxTimes: dto.maxTimes || stepsData.length,
        steps: stepsData as any,
        messageTemplate: dto.messageTemplate || stepsData[0]?.content || null,
        channelIds: dto.channelIds || [],
        excludeTagIds: dto.excludeTagIds || [],
        isEnabled: dto.isEnabled ?? true,
        createdBy: userId,
      },
    });

    this.logger.log(`Đã tạo quy tắc follow-up mới [ID: ${rule.id}] cho tenant [${tenantId}]`);
    return rule;
  }

  /**
   * Lấy danh sách tất cả các quy tắc follow-up của tenant
   */
  async getRules(tenantId: string): Promise<FollowUpRule[]> {
    return this.prisma.followUpRule.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Lấy chi tiết một quy tắc
   */
  async getRuleById(tenantId: string, id: string): Promise<FollowUpRule> {
    const rule = await this.prisma.followUpRule.findFirst({
      where: { id, tenantId },
    });
    if (!rule) {
      throw new NotFoundException('Không tìm thấy quy tắc follow-up');
    }
    return rule;
  }

  /**
   * Cập nhật quy tắc
   */
  async updateRule(
    tenantId: string,
    id: string,
    dto: UpdateFollowUpRuleDto,
  ): Promise<FollowUpRule> {
    const existing = await this.getRuleById(tenantId, id);

    const updated = await this.prisma.followUpRule.update({
      where: { id: existing.id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.condition !== undefined && { condition: dto.condition }),
        ...(dto.delayHours !== undefined && { delayHours: dto.delayHours }),
        ...(dto.maxTimes !== undefined && { maxTimes: dto.maxTimes }),
        ...(dto.steps !== undefined && { steps: sanitizeSteps(dto.steps) as any }),
        ...(dto.messageTemplate !== undefined && { messageTemplate: dto.messageTemplate }),
        ...(dto.channelIds !== undefined && { channelIds: dto.channelIds }),
        ...(dto.excludeTagIds !== undefined && { excludeTagIds: dto.excludeTagIds }),
        ...(dto.isEnabled !== undefined && { isEnabled: dto.isEnabled }),
      },
    });

    this.logger.log(`Đã cập nhật quy tắc follow-up [ID: ${id}]`);
    return updated;
  }

  /**
   * Bật / Tắt trạng thái hoạt động của quy tắc
   */
  async toggleRule(tenantId: string, id: string, isEnabled?: boolean): Promise<FollowUpRule> {
    const existing = await this.getRuleById(tenantId, id);
    const nextState = isEnabled !== undefined ? isEnabled : !existing.isEnabled;

    const updated = await this.prisma.followUpRule.update({
      where: { id },
      data: { isEnabled: nextState },
    });

    this.logger.log(`Đã chuyển trạng thái quy tắc follow-up [ID: ${id}] -> ${nextState}`);
    return updated;
  }

  /**
   * Xóa quy tắc follow-up
   */
  async deleteRule(tenantId: string, id: string): Promise<{ success: boolean }> {
    const existing = await this.getRuleById(tenantId, id);

    await this.prisma.followUpRule.delete({
      where: { id: existing.id },
    });

    this.logger.log(`Đã xóa quy tắc follow-up [ID: ${id}]`);
    return { success: true };
  }

  /**
   * Quét các cuộc hội thoại im lặng thỏa mãn điều kiện và gửi tin nhắn nhắc nhở (Được Cron gọi định kỳ)
   */
  async processFollowUps(): Promise<{ processed: number; sent: number; failed: number }> {
    // Gửi giãn cách ngẫu nhiên nên một lượt có thể kéo dài nhiều phút; chặn chạy chồng lượt
    // (cron 5 phút / bấm "Quét ngay") để không gửi trùng follow-up.
    if (this.isProcessing) {
      this.logger.warn('Đang có lượt quét follow-up chạy, bỏ qua lượt gọi trùng.');
      return { processed: 0, sent: 0, failed: 0 };
    }
    this.isProcessing = true;
    try {
      return await this.runFollowUps();
    } finally {
      this.isProcessing = false;
    }
  }

  private async runFollowUps(): Promise<{ processed: number; sent: number; failed: number }> {
    const activeRules = await this.prisma.followUpRule.findMany({
      where: { isEnabled: true },
    });

    if (activeRules.length === 0) {
      return { processed: 0, sent: 0, failed: 0 };
    }

    let totalProcessed = 0;
    let totalSent = 0;
    let totalFailed = 0;
    const now = new Date();
    const variantPicker = new VariantPicker();

    for (const rule of activeRules) {
      const tenantId = rule.tenantId;

      // 1. Kiểm tra Anti-ban
      const antiBan = await this.rateLimitService.checkCanSend(tenantId);
      if (!antiBan.allowed) {
        this.logger.warn(`Tenant [${tenantId}] bị hoãn follow-up do Anti-ban: ${antiBan.reason}`);
        continue;
      }

      // 2. Parse sequence steps
      const steps = Array.isArray(rule.steps) && rule.steps.length > 0
        ? (rule.steps as Array<{
            stepNumber: number;
            delayHours: number;
            content: string;
            mediaUrl?: string;
            variants?: string[];
          }>)
        : [
            {
              stepNumber: 1,
              delayHours: rule.delayHours,
              content: rule.messageTemplate || 'Dạ shop chào bạn ạ!',
            },
          ];

      // Lấy danh sách cuộc hội thoại hợp lệ (Bỏ qua đã xóa, tắt chuông, đang khóa VIP, đã hoàn tất hỗ trợ, chat nhóm)
      const conversations = await this.prisma.conversation.findMany({
        where: {
          tenantId,
          isDeleted: false,
          isMuted: false,
          isLocked: false,
          isResolved: false,
          isGroup: false,
          ...(rule.channelIds && rule.channelIds.length > 0 ? { channelId: { in: rule.channelIds } } : {}),
        },
        include: {
          customer: true,
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      for (const conv of conversations) {
        // Bỏ qua nếu hội thoại có nhãn nằm trong danh sách loại trừ (Tag Blacklist - VD: Đã chốt đơn, Đã thanh toán)
        if (
          Array.isArray(rule.excludeTagIds) &&
          rule.excludeTagIds.length > 0 &&
          Array.isArray(conv.tagIds) &&
          conv.tagIds.some((t) => rule.excludeTagIds.includes(t))
        ) {
          continue;
        }

        // Bỏ qua nếu khách hàng đã chốt đơn hoặc không có nhu cầu (pipeline stage)
        if (conv.customer?.pipelineStage === 'closed' || conv.customer?.pipelineStage === 'lost') {
          continue;
        }

        const lastMsg = conv.messages[0];
        if (!lastMsg) continue;

        // Tính thời gian trôi qua tính từ tin nhắn gần nhất
        const elapsedHours = (now.getTime() - new Date(lastMsg.createdAt).getTime()) / (1000 * 60 * 60);

        // Kiểm tra điều kiện:
        // 'no_reply': Khách nhắn (inbound) nhưng mình chưa rep quá X giờ
        // 'no_inbound': Mình nhắn (outbound) nhưng khách không trả lời quá X giờ
        const matchesCondition =
          (rule.condition === 'no_reply' && lastMsg.direction === 'inbound') ||
          (rule.condition === 'no_inbound' && lastMsg.direction === 'outbound') ||
          rule.condition === 'custom';

        if (!matchesCondition) continue;

        // Lấy lịch sử log các lần gửi follow-up của rule này cho conversation này
        const logs = await this.prisma.followUpLog.findMany({
          where: {
            tenantId,
            ruleId: rule.id,
            conversationId: conv.id,
            status: 'sent',
          },
          orderBy: { stepNumber: 'desc' },
        });

        // Nếu khách hàng đã phản hồi sau lần gửi follow-up gần nhất thì reset chu kỳ
        const lastSentLog = logs[0];
        if (lastSentLog && lastMsg.direction === 'inbound' && new Date(lastMsg.createdAt) > new Date(lastSentLog.sentAt)) {
          // Khách đã tương tác lại -> reset log cho chu kỳ mới (bỏ qua không spam tiếp)
          continue;
        }

        const nextStepNumber = (lastSentLog?.stepNumber || 0) + 1;
        if (nextStepNumber > rule.maxTimes || nextStepNumber > steps.length) {
          // Đã gửi đủ số lần tối đa
          continue;
        }

        const stepToExecute = steps.find((s) => s.stepNumber === nextStepNumber) || steps[0];
        if (elapsedHours < stepToExecute.delayHours) {
          // Chưa đủ thời gian delay
          continue;
        }

        // Giãn cách ngẫu nhiên theo kênh (Anti-ban). Bị chặn cứng (ngoài giờ / hết hạn mức) → dừng tenant này.
        const slot = await this.rateLimitService.waitForSlot(tenantId, conv.channelId);
        if (!slot.allowed) {
          this.logger.warn(`Tenant [${tenantId}] dừng follow-up do Anti-ban: ${slot.reason}`);
          break;
        }

        totalProcessed++;

        // Render template biến
        // Chọn biến thể của bước này (xoay vòng, không lặp liên tiếp); không có → nội dung gốc
        const messageText = variantPicker
          .next(`${rule.id}:${stepToExecute.stepNumber}`, stepToExecute.content || '', stepToExecute.variants)
          .replace(/{ten}/g, conv.customer?.name || conv.title || 'Quý khách')
          .replace(/{phone}/g, conv.customer?.phone || '')
          .replace(/{gio}/g, `${now.getHours()}:${now.getMinutes() < 10 ? '0' : ''}${now.getMinutes()}`);

        try {
          // Gửi tin nhắn qua InboxService
          await this.inboxService.sendMessage(tenantId, {
            conversationId: conv.id,
            content: messageText,
            mediaUrl: stepToExecute.mediaUrl,
          });

          // Ghi nhận anti-ban
          await this.rateLimitService.recordSent(tenantId, conv.channelId);

          // Ghi log thành công
          await this.prisma.followUpLog.create({
            data: {
              tenantId,
              ruleId: rule.id,
              conversationId: conv.id,
              customerId: conv.customerId,
              stepNumber: nextStepNumber,
              status: 'sent',
              sentAt: new Date(),
            },
          });

          totalSent++;
          this.logger.log(
            `Đã gửi follow-up bước [${nextStepNumber}] rule [${rule.name}] cho conv [${conv.id}]`,
          );
        } catch (err: any) {
          totalFailed++;
          this.logger.error(`Lỗi khi gửi follow-up conv [${conv.id}]: ${err?.message}`);

          await this.prisma.followUpLog.create({
            data: {
              tenantId,
              ruleId: rule.id,
              conversationId: conv.id,
              customerId: conv.customerId,
              stepNumber: nextStepNumber,
              status: 'failed',
              errorMessage: err?.message || 'Lỗi gửi tin',
              sentAt: new Date(),
            },
          });
        }
      }
    }

    return { processed: totalProcessed, sent: totalSent, failed: totalFailed };
  }
}

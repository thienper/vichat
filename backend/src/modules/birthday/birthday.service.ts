import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { SaveBirthdayConfigDto } from './dto/save-birthday-config.dto';
import { SendTestBirthdayDto } from './dto/send-test-birthday.dto';
import { BirthdayConfig } from '@prisma/client';
import { InboxService } from '../inbox/inbox.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';
import { VariantPicker, sanitizeVariantList } from '../ai/message-variants/message-variants.util';

export interface TodayBirthdayStats {
  totalToday: number;
  sentToday: number;
  pendingToday: number;
}

@Injectable()
export class BirthdayService {
  private readonly logger = new Logger(BirthdayService.name);
  private readonly running = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    private readonly rateLimitService: RateLimitService,
  ) {}

  /**
   * Lấy cấu hình gửi lời chúc sinh nhật của tenant (tạo mặc định nếu chưa có)
   */
  async getConfig(tenantId: string): Promise<BirthdayConfig> {
    let config = await this.prisma.birthdayConfig.findUnique({
      where: { tenantId },
    });

    if (!config) {
      config = await this.prisma.birthdayConfig.create({
        data: {
          tenantId,
          isEnabled: true,
          messageTemplate:
            'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
          sendHour: '08:00',
          minBirthYear: 1970,
          maxBirthYear: 2010,
          channelIds: [],
        },
      });
      this.logger.log(`Đã khởi tạo cấu hình chúc mừng sinh nhật mặc định cho tenant [${tenantId}]`);
    }

    return config;
  }

  /**
   * Lưu / cập nhật cấu hình sinh nhật
   */
  async saveConfig(
    tenantId: string,
    userId: string,
    dto: SaveBirthdayConfigDto,
  ): Promise<BirthdayConfig> {
    const updated = await this.prisma.birthdayConfig.upsert({
      where: { tenantId },
      create: {
        tenantId,
        isEnabled: dto.isEnabled ?? true,
        messageTemplate: dto.messageTemplate,
        messageVariants: sanitizeVariantList(dto.messageVariants) as any,
        sendHour: dto.sendHour || '08:00',
        minBirthYear: dto.minBirthYear,
        maxBirthYear: dto.maxBirthYear,
        channelIds: dto.channelIds || [],
        createdBy: userId,
      },
      update: {
        ...(dto.isEnabled !== undefined && { isEnabled: dto.isEnabled }),
        messageTemplate: dto.messageTemplate,
        ...(dto.messageVariants !== undefined && {
          messageVariants: sanitizeVariantList(dto.messageVariants) as any,
        }),
        sendHour: dto.sendHour || '08:00',
        minBirthYear: dto.minBirthYear,
        maxBirthYear: dto.maxBirthYear,
        channelIds: dto.channelIds || [],
      },
    });

    this.logger.log(`Đã cập nhật cấu hình chúc mừng sinh nhật cho tenant [${tenantId}]`);
    return updated;
  }

  /**
   * Thống kê số khách hàng có sinh nhật hôm nay
   */
  async getTodayBirthdayStats(tenantId: string): Promise<TodayBirthdayStats> {
    const config = await this.getConfig(tenantId);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentDay = now.getDate(); // 1-31

    // Lấy tất cả khách hàng chưa bị xóa có ngày sinh
    const customers = await this.prisma.customer.findMany({
      where: {
        tenantId,
        isDeleted: false,
        dateOfBirth: { not: null },
      },
      select: {
        id: true,
        dateOfBirth: true,
      },
    });

    const matchingCustomers = customers.filter((c) => {
      if (!c.dateOfBirth) return false;
      const dob = new Date(c.dateOfBirth);
      if (dob.getMonth() + 1 !== currentMonth || dob.getDate() !== currentDay) {
        return false;
      }
      const birthYear = dob.getFullYear();
      if (config.minBirthYear && birthYear < config.minBirthYear) return false;
      if (config.maxBirthYear && birthYear > config.maxBirthYear) return false;
      return true;
    });

    const matchingIds = matchingCustomers.map((c) => c.id);

    if (matchingIds.length === 0) {
      return { totalToday: 0, sentToday: 0, pendingToday: 0 };
    }

    // Đếm số khách đã được gửi lời chúc trong năm nay
    const sentLogs = await this.prisma.birthdayLog.findMany({
      where: {
        tenantId,
        year: currentYear,
        customerId: { in: matchingIds },
        status: 'sent',
      },
      select: { customerId: true },
    });

    const sentCount = sentLogs.length;
    const pendingCount = Math.max(0, matchingIds.length - sentCount);

    return {
      totalToday: matchingIds.length,
      sentToday: sentCount,
      pendingToday: pendingCount,
    };
  }

  /**
   * Quét và gửi lời chúc sinh nhật cho các khách hàng thỏa mãn (hỗ trợ gọi từ Cron hoặc Run Now)
   */
  async processTodayBirthdays(targetTenantId?: string): Promise<{ processed: number; sent: number; failed: number }> {
    // Gửi giãn cách ngẫu nhiên nên một lượt có thể kéo dài nhiều phút; chặn chạy chồng lượt
    // (cron 30 phút / bấm "Chạy ngay") để không gửi trùng lời chúc.
    const lockKey = targetTenantId ?? '*';
    if (this.running.has('*') || this.running.has(lockKey)) {
      this.logger.warn(`Đang có lượt gửi sinh nhật chạy (${lockKey}), bỏ qua lượt gọi trùng.`);
      return { processed: 0, sent: 0, failed: 0 };
    }
    this.running.add(lockKey);
    try {
      return await this.runTodayBirthdays(targetTenantId);
    } finally {
      this.running.delete(lockKey);
    }
  }

  private async runTodayBirthdays(
    targetTenantId?: string,
  ): Promise<{ processed: number; sent: number; failed: number }> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDay = now.getDate();

    // Lấy danh sách configs được kích hoạt
    const configs = await this.prisma.birthdayConfig.findMany({
      where: {
        isEnabled: true,
        ...(targetTenantId ? { tenantId: targetTenantId } : {}),
      },
    });

    let totalProcessed = 0;
    let totalSent = 0;
    let totalFailed = 0;
    const variantPicker = new VariantPicker();

    for (const cfg of configs) {
      const tenantId = cfg.tenantId;

      // 1. Kiểm tra Anti-ban
      const canSend = await this.rateLimitService.checkCanSend(tenantId);
      if (!canSend.allowed) {
        this.logger.warn(`Tenant [${tenantId}] bị chặn gửi sinh nhật do Anti-ban: ${canSend.reason}`);
        continue;
      }

      // 2. Lấy danh sách khách hàng sinh nhật hôm nay
      const customers = await this.prisma.customer.findMany({
        where: {
          tenantId,
          isDeleted: false,
          dateOfBirth: { not: null },
        },
        include: {
          conversations: {
            where: { isDeleted: false },
            orderBy: { lastMessageAt: 'desc' },
            take: 1,
          },
        },
      });

      const todayCandidates = customers.filter((c) => {
        if (!c.dateOfBirth) return false;
        const dob = new Date(c.dateOfBirth);
        if (dob.getMonth() + 1 !== currentMonth || dob.getDate() !== currentDay) {
          return false;
        }
        const birthYear = dob.getFullYear();
        if (cfg.minBirthYear && birthYear < cfg.minBirthYear) return false;
        if (cfg.maxBirthYear && birthYear > cfg.maxBirthYear) return false;
        return true;
      });

      for (const customer of todayCandidates) {
        totalProcessed++;

        // Kiểm tra xem đã gửi chúc mừng năm nay chưa
        const alreadySent = await this.prisma.birthdayLog.findUnique({
          where: {
            tenantId_customerId_year: {
              tenantId,
              customerId: customer.id,
              year: currentYear,
            },
          },
        });

        if (alreadySent && alreadySent.status === 'sent') {
          continue;
        }

        // Tìm cuộc hội thoại phù hợp
        let conv = customer.conversations[0];
        if (cfg.channelIds && cfg.channelIds.length > 0) {
          conv = customer.conversations.find((cv) => cfg.channelIds.includes(cv.channelId)) || conv;
        }

        if (!conv) {
          this.logger.warn(`Không tìm thấy cuộc hội thoại hợp lệ để gửi sinh nhật cho KH [${customer.id}]`);
          continue;
        }

        // Giãn cách ngẫu nhiên theo kênh (Anti-ban). Bị chặn cứng (ngoài giờ / hết hạn mức) → dừng tenant này.
        const slot = await this.rateLimitService.waitForSlot(tenantId, conv.channelId);
        if (!slot.allowed) {
          this.logger.warn(`Tenant [${tenantId}] dừng gửi sinh nhật do Anti-ban: ${slot.reason}`);
          break;
        }

        // Tạo nội dung tin nhắn thay thế biến
        // Chọn biến thể (xoay vòng, không lặp liên tiếp); không có → mẫu gốc
        const template = variantPicker.next(
          `birthday:${tenantId}`,
          cfg.messageTemplate,
          cfg.messageVariants,
        );
        const messageText = this.interpolateTemplate(template, {
          ten: customer.name || 'Quý khách',
          phone: customer.phone || '',
          ngay: `${currentDay}/${currentMonth}/${currentYear}`,
          gio: `${now.getHours()}:${now.getMinutes() < 10 ? '0' : ''}${now.getMinutes()}`,
        });

        try {
          // Gửi tin nhắn qua InboxService
          await this.inboxService.sendMessage(tenantId, {
            conversationId: conv.id,
            content: messageText,
          });

          // Ghi nhận anti-ban
          await this.rateLimitService.recordSent(tenantId, conv.channelId);

          // Ghi log thành công
          await this.prisma.birthdayLog.upsert({
            where: {
              tenantId_customerId_year: {
                tenantId,
                customerId: customer.id,
                year: currentYear,
              },
            },
            create: {
              tenantId,
              customerId: customer.id,
              channelId: conv.channelId,
              year: currentYear,
              status: 'sent',
              sentAt: new Date(),
            },
            update: {
              status: 'sent',
              sentAt: new Date(),
              errorMessage: null,
            },
          });

          totalSent++;
          this.logger.log(`Đã gửi lời chúc sinh nhật thành công cho KH [${customer.name || customer.id}]`);
        } catch (err: any) {
          totalFailed++;
          this.logger.error(`Lỗi khi gửi lời chúc sinh nhật cho KH [${customer.id}]: ${err?.message}`);

          await this.prisma.birthdayLog.upsert({
            where: {
              tenantId_customerId_year: {
                tenantId,
                customerId: customer.id,
                year: currentYear,
              },
            },
            create: {
              tenantId,
              customerId: customer.id,
              channelId: conv.channelId,
              year: currentYear,
              status: 'failed',
              errorMessage: err?.message || 'Lỗi gửi tin',
            },
            update: {
              status: 'failed',
              errorMessage: err?.message || 'Lỗi gửi tin',
            },
          });
        }
      }
    }

    return { processed: totalProcessed, sent: totalSent, failed: totalFailed };
  }

  /**
   * Gửi tin nhắn thử nghiệm
   */
  async sendTestGreeting(
    tenantId: string,
    dto: SendTestBirthdayDto,
  ): Promise<{ success: boolean; message: string }> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, tenantId, isDeleted: false },
      include: { customer: true },
    });

    if (!conv) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại để gửi thử');
    }

    const config = await this.getConfig(tenantId);
    // Gửi thử: nếu không truyền mẫu, bốc ngẫu nhiên 1 biến thể để chủ shop xem thực tế
    const template =
      dto.template || new VariantPicker().next('birthday:test', config.messageTemplate, config.messageVariants);
    const now = new Date();

    const messageText = this.interpolateTemplate(template, {
      ten: conv.customer?.name || conv.title || 'Quý khách',
      phone: conv.customer?.phone || '',
      ngay: `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`,
      gio: `${now.getHours()}:${now.getMinutes() < 10 ? '0' : ''}${now.getMinutes()}`,
    });

    await this.inboxService.sendMessage(tenantId, {
      conversationId: conv.id,
      content: `[GỬI THỬ NGHIỆM SINH NHẬT]\n${messageText}`,
    });

    return { success: true, message: 'Đã gửi thử tin nhắn sinh nhật thành công' };
  }

  /**
   * Helper thay thế các biến {ten}, {phone}, {ngay}, {gio}
   */
  private interpolateTemplate(
    template: string,
    vars: { ten: string; phone: string; ngay: string; gio: string },
  ): string {
    return template
      .replace(/{ten}/g, vars.ten)
      .replace(/{phone}/g, vars.phone)
      .replace(/{ngay}/g, vars.ngay)
      .replace(/{gio}/g, vars.gio);
  }
}

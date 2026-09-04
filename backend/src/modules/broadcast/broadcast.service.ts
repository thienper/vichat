import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { EstimateAudienceDto } from './dto/estimate-audience.dto';
import { BroadcastCampaign } from '@prisma/client';
import { InboxService } from '../inbox/inbox.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';
import { PackageFeaturesService } from '../package-features/package-features.service';

export interface CampaignWithStats extends BroadcastCampaign {
  progress?: string;
  scheduleText?: string;
}

@Injectable()
export class BroadcastService {
  private readonly logger = new Logger(BroadcastService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    private readonly rateLimitService: RateLimitService,
    private readonly packageFeatures: PackageFeaturesService,
  ) {}

  /**
   * Ước tính số lượng khách hàng mục tiêu thỏa mãn bộ lọc
   */
  async estimateAudience(tenantId: string, dto: EstimateAudienceDto): Promise<{ count: number; customerIds: string[] }> {
    const customerIds = await this.findMatchingCustomerIds(tenantId, dto.audienceType, dto.audienceFilter, dto.platform, dto.channelId);
    return { count: customerIds.length, customerIds };
  }

  /**
   * Tạo chiến dịch gửi tin hàng loạt mới
   */
  async createCampaign(
    tenantId: string,
    userId: string,
    dto: CreateCampaignDto,
  ): Promise<BroadcastCampaign> {
    // BR-X: Gate theo feature flag `broadcast` trong gói cước.
    // Throw 403 nếu gói hiện tại không bật Broadcast.
    await this.packageFeatures.assertFeature(tenantId, 'broadcast');

    if (!dto.messageContent && !dto.mediaUrl) {
      throw new BadRequestException('Vui lòng nhập nội dung tin nhắn hoặc chọn hình ảnh');
    }

    const scheduledDate = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    let initialStatus = 'draft';

    if (dto.isImmediate) {
      initialStatus = 'running';
    } else if (scheduledDate) {
      initialStatus = 'scheduled';
    }

    // 1. Tìm các khách hàng mục tiêu
    const matchingCustomerIds = await this.findMatchingCustomerIds(
      tenantId,
      dto.audienceType,
      dto.audienceFilter,
      dto.platform,
      dto.channelId,
    );

    // 2. Tạo campaign
    const campaign = await this.prisma.broadcastCampaign.create({
      data: {
        tenantId,
        name: dto.name,
        type: dto.type || 'text',
        platform: dto.platform || 'all',
        channelId: dto.channelId || null,
        audienceType: dto.audienceType || 'all',
        audienceFilter: (dto.audienceFilter as any) || null,
        messageContent: dto.messageContent || null,
        mediaUrl: dto.mediaUrl || null,
        scheduledAt: scheduledDate,
        isImmediate: dto.isImmediate ?? false,
        intervalSeconds: dto.intervalSeconds || 3,
        status: initialStatus,
        totalRecipients: matchingCustomerIds.length,
        sentCount: 0,
        failedCount: 0,
        createdBy: userId,
        startedAt: dto.isImmediate ? new Date() : null,
      },
    });

    // 3. Tạo danh sách recipients
    if (matchingCustomerIds.length > 0) {
      await this.prisma.broadcastRecipient.createMany({
        data: matchingCustomerIds.map((cid) => ({
          campaignId: campaign.id,
          customerId: cid,
          status: 'pending',
        })),
        skipDuplicates: true,
      });
    }

    this.logger.log(
      `Đã tạo chiến dịch [${campaign.name}] với ${matchingCustomerIds.length} người nhận (Trạng thái: ${initialStatus})`,
    );

    // Nếu gửi ngay lập tức -> kích hoạt background process
    if (dto.isImmediate) {
      setImmediate(() => {
        this.executeCampaign(campaign.id).catch((err) => {
          this.logger.error(`Lỗi thực thi campaign [${campaign.id}]: ${err?.message}`, err?.stack);
        });
      });
    }

    return campaign;
  }

  /**
   * Lấy danh sách chiến dịch gửi tin hàng loạt
   */
  async getCampaigns(tenantId: string): Promise<CampaignWithStats[]> {
    const campaigns = await this.prisma.broadcastCampaign.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });

    return campaigns.map((c) => {
      let progress = '0%';
      if (c.totalRecipients > 0) {
        const percent = Math.round(((c.sentCount + c.failedCount) / c.totalRecipients) * 100);
        progress = `${c.sentCount}/${c.totalRecipients} (${percent}%)`;
      }

      let scheduleText = 'Gửi ngay';
      if (c.scheduledAt) {
        const dt = new Date(c.scheduledAt);
        scheduleText = `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()} ${dt.getHours()}:${dt.getMinutes() < 10 ? '0' : ''}${dt.getMinutes()}`;
      }

      return {
        ...c,
        progress,
        scheduleText,
      };
    });
  }

  /**
   * Lấy chi tiết chiến dịch
   */
  async getCampaignById(tenantId: string, id: string): Promise<BroadcastCampaign> {
    const campaign = await this.prisma.broadcastCampaign.findFirst({
      where: { id, tenantId },
      include: {
        recipients: {
          take: 50,
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Không tìm thấy chiến dịch');
    }

    return campaign;
  }

  /**
   * Cập nhật chiến dịch (chỉ khi đang ở trạng thái draft)
   */
  async updateCampaign(
    tenantId: string,
    id: string,
    dto: UpdateCampaignDto,
  ): Promise<BroadcastCampaign> {
    const existing = await this.getCampaignById(tenantId, id);

    if (existing.status !== 'draft' && existing.status !== 'scheduled') {
      throw new BadRequestException('Chỉ có thể chỉnh sửa chiến dịch đang ở trạng thái Nháp hoặc Đã lên lịch');
    }

    const scheduledDate = dto.scheduledAt ? new Date(dto.scheduledAt) : existing.scheduledAt;

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.platform !== undefined && { platform: dto.platform }),
        ...(dto.channelId !== undefined && { channelId: dto.channelId }),
        ...(dto.audienceType !== undefined && { audienceType: dto.audienceType }),
        ...(dto.audienceFilter !== undefined && { audienceFilter: dto.audienceFilter as any }),
        ...(dto.messageContent !== undefined && { messageContent: dto.messageContent }),
        ...(dto.mediaUrl !== undefined && { mediaUrl: dto.mediaUrl }),
        ...(dto.scheduledAt !== undefined && { scheduledAt: scheduledDate }),
        ...(dto.isImmediate !== undefined && { isImmediate: dto.isImmediate }),
        ...(dto.intervalSeconds !== undefined && { intervalSeconds: dto.intervalSeconds }),
      },
    });

    this.logger.log(`Đã cập nhật chiến dịch [ID: ${id}]`);
    return updated;
  }

  /**
   * Lên lịch chạy chiến dịch
   */
  async scheduleCampaign(tenantId: string, id: string): Promise<BroadcastCampaign> {
    const existing = await this.getCampaignById(tenantId, id);

    if (!existing.scheduledAt) {
      throw new BadRequestException('Chiến dịch chưa được cấu hình thời gian hẹn gửi');
    }

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: { status: 'scheduled' },
    });

    this.logger.log(`Đã chuyển chiến dịch [${id}] sang trạng thái scheduled`);
    return updated;
  }

  /**
   * Hủy chiến dịch
   */
  async cancelCampaign(tenantId: string, id: string): Promise<BroadcastCampaign> {
    const existing = await this.getCampaignById(tenantId, id);

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: { status: 'cancelled' },
    });

    this.logger.log(`Đã hủy chiến dịch [${id}]`);
    return updated;
  }

  /**
   * Xóa chiến dịch
   */
  async deleteCampaign(tenantId: string, id: string): Promise<{ success: boolean }> {
    const existing = await this.getCampaignById(tenantId, id);

    await this.prisma.broadcastCampaign.delete({
      where: { id: existing.id },
    });

    this.logger.log(`Đã xóa chiến dịch [ID: ${id}]`);
    return { success: true };
  }

  /**
   * Thực thi gửi tin nhắn cho chiến dịch (hỗ trợ phân phối tuần tự theo Anti-ban)
   */
  async executeCampaign(campaignId: string): Promise<void> {
    const campaign = await this.prisma.broadcastCampaign.findUnique({
      where: { id: campaignId },
      include: {
        recipients: {
          where: { status: 'pending' },
          take: 1000,
        },
      },
    });

    if (!campaign || campaign.status === 'cancelled' || campaign.status === 'completed') {
      return;
    }

    await this.prisma.broadcastCampaign.update({
      where: { id: campaignId },
      data: { status: 'running', startedAt: campaign.startedAt || new Date() },
    });

    this.logger.log(`Bắt đầu chạy chiến dịch [${campaign.name}] (ID: ${campaign.id})`);

    const tenantId = campaign.tenantId;
    const intervalMs = Math.max(1000, (campaign.intervalSeconds || 3) * 1000);
    const now = new Date();

    for (const recipient of campaign.recipients) {
      // 1. Kiểm tra Anti-ban trước mỗi tin
      const antiBan = await this.rateLimitService.checkCanSend(tenantId, campaign.channelId || undefined);
      if (!antiBan.allowed) {
        this.logger.warn(`Chiến dịch [${campaign.id}] tạm dừng do Anti-ban: ${antiBan.reason}`);
        await this.prisma.broadcastCampaign.update({
          where: { id: campaignId },
          data: { status: 'paused', errorMessage: antiBan.reason },
        });
        return;
      }

      // 2. Tìm cuộc hội thoại phù hợp của khách hàng
      const conv = await this.prisma.conversation.findFirst({
        where: {
          tenantId,
          customerId: recipient.customerId,
          isDeleted: false,
          ...(campaign.channelId ? { channelId: campaign.channelId } : {}),
          ...(campaign.platform && campaign.platform !== 'all' ? { platform: campaign.platform } : {}),
        },
        include: { customer: true },
      });

      if (!conv) {
        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'skipped',
            errorMessage: 'Không tìm thấy cuộc hội thoại phù hợp trên kênh',
          },
        });
        continue;
      }

      // 3. Interpolate message variables
      const messageText = (campaign.messageContent || '')
        .replace(/{ten}/g, conv.customer?.name || conv.title || 'Quý khách')
        .replace(/{phone}/g, conv.customer?.phone || '')
        .replace(/{gio}/g, `${now.getHours()}:${now.getMinutes() < 10 ? '0' : ''}${now.getMinutes()}`);

      try {
        // Gửi tin nhắn qua InboxService
        await this.inboxService.sendMessage(tenantId, {
          conversationId: conv.id,
          content: messageText || undefined,
          mediaUrl: campaign.mediaUrl || undefined,
        });

        // Ghi nhận anti-ban
        this.rateLimitService.recordSent(conv.channelId);

        // Cập nhật recipient
        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: { status: 'sent', sentAt: new Date() },
        });

        // Tăng sentCount của campaign
        await this.prisma.broadcastCampaign.update({
          where: { id: campaignId },
          data: { sentCount: { increment: 1 } },
        });

        // Giãn cách theo Anti-ban
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      } catch (err: any) {
        this.logger.error(`Lỗi gửi tin cho recipient [${recipient.id}]: ${err?.message}`);

        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'failed',
            errorMessage: err?.message || 'Lỗi gửi tin',
          },
        });

        await this.prisma.broadcastCampaign.update({
          where: { id: campaignId },
          data: { failedCount: { increment: 1 } },
        });
      }
    }

    // Kiểm tra xem còn recipient pending nào không
    const remainingPending = await this.prisma.broadcastRecipient.count({
      where: { campaignId, status: 'pending' },
    });

    if (remainingPending === 0) {
      await this.prisma.broadcastCampaign.update({
        where: { id: campaignId },
        data: { status: 'completed', completedAt: new Date() },
      });
      this.logger.log(`Chiến dịch [${campaign.name}] đã hoàn thành 100%!`);
    }
  }

  /**
   * Helper tìm danh sách customerIds khớp với bộ lọc
   */
  private async findMatchingCustomerIds(
    tenantId: string,
    audienceType?: string,
    audienceFilter?: any,
    platform?: string,
    channelId?: string,
  ): Promise<string[]> {
    const whereClause: any = {
      tenantId,
      isDeleted: false,
    };

    if (audienceFilter?.gender && audienceFilter.gender !== 'all') {
      whereClause.gender = audienceFilter.gender;
    }

    if (platform && platform !== 'all') {
      whereClause.platform = platform;
    }

    if (channelId) {
      whereClause.channelId = channelId;
    }

    if (audienceType === 'tag' && audienceFilter?.tagIds && audienceFilter.tagIds.length > 0) {
      whereClause.tagIds = { hasSome: audienceFilter.tagIds };
    } else if (audienceType === 'group' && audienceFilter?.groupIds && audienceFilter.groupIds.length > 0) {
      whereClause.groups = {
        some: {
          groupId: { in: audienceFilter.groupIds },
        },
      };
    } else if (audienceType === 'custom' && audienceFilter?.customerIds && audienceFilter.customerIds.length > 0) {
      whereClause.id = { in: audienceFilter.customerIds };
    }

    const customers = await this.prisma.customer.findMany({
      where: whereClause,
      select: { id: true },
    });

    return customers.map((c) => c.id);
  }
}

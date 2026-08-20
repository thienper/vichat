import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BroadcastService } from './broadcast.service';
import { PrismaService } from '../../infra/prisma.service';

@Injectable()
export class BroadcastCron {
  private readonly logger = new Logger(BroadcastCron.name);

  constructor(
    private readonly broadcastService: BroadcastService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Quét các chiến dịch đã đến hẹn gửi mỗi 30 giây
   */
  @Cron(CronExpression.EVERY_30_SECONDS)
  async handleScheduledCampaigns() {
    const now = new Date();

    const dueCampaigns = await this.prisma.broadcastCampaign.findMany({
      where: {
        status: 'scheduled',
        scheduledAt: {
          lte: now,
        },
      },
      take: 5,
    });

    if (dueCampaigns.length === 0) {
      return;
    }

    this.logger.log(`Tìm thấy ${dueCampaigns.length} chiến dịch gửi tin hàng loạt đến hạn chạy.`);

    for (const campaign of dueCampaigns) {
      this.broadcastService.executeCampaign(campaign.id).catch((err) => {
        this.logger.error(`Lỗi thực thi chiến dịch [${campaign.id}]: ${err?.message}`, err?.stack);
      });
    }
  }
}

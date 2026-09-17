import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Phase 1 (Webhook Production Architecture): WebhookEvent cleanup cron.
 *
 * Bảng WebhookEvent dùng để dedup inbound webhook (Meta retry 5 lần / 5s).
 * Mỗi inbound message tạo 1 row → table phình rất nhanh nếu không cleanup.
 *
 * Schema (prisma/schema.prisma:388-399) đã có comment: "Cleanup: scheduled job
 * xoá rows > 30 ngày (sẽ thêm ở cron module sau)" — implement ở đây.
 *
 * Tần suất: mỗi ngày lúc 3 giờ sáng (giờ Việt Nam), tránh giờ cao điểm.
 *
 * Nếu table phình >100K rows → nên thêm index `[receivedAt]` (chưa có ở schema hiện tại).
 * Có thể dùng raw SQL: `DELETE FROM "WebhookEvent" WHERE "receivedAt" < $1` cho
 * performance, nhưng Prisma deleteMany đã OK cho <1M rows.
 */
@Injectable()
export class WebhookEventCleanupCron {
  private readonly logger = new Logger(WebhookEventCleanupCron.name);

  /** Retention window: 30 ngày. */
  private static readonly RETENTION_DAYS = 30;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Cron job chạy lúc 3h sáng mỗi ngày theo giờ Việt Nam (Asia/Ho_Chi_Minh).
   * Fix F7: pin timezone để không phụ thuộc server TZ. CronExpression.EVERY_DAY_AT_3AM = '0 3 * * *'.
   */
  @Cron('0 3 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async handleCleanup(): Promise<void> {
    const cutoffDate = new Date(
      Date.now() - WebhookEventCleanupCron.RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );

    try {
      const result = await this.prisma.webhookEvent.deleteMany({
        where: { receivedAt: { lt: cutoffDate } },
      });
      this.logger.log(
        `[WebhookEventCleanup] Đã xóa ${result.count} rows cũ hơn ${WebhookEventCleanupCron.RETENTION_DAYS} ngày (cutoff=${cutoffDate.toISOString()}).`,
      );
    } catch (err) {
      this.logger.error(
        `[WebhookEventCleanup] Lỗi khi xóa WebhookEvent rows: ${(err as Error).message}`,
      );
      // Không throw — cron tiếp tục chạy ngày hôm sau.
    }
  }
}
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FollowUpService } from './follow-up.service';

@Injectable()
export class FollowUpCron {
  private readonly logger = new Logger(FollowUpCron.name);

  constructor(private readonly followUpService: FollowUpService) {}

  /**
   * Quét và xử lý kịch bản Follow-up tự động mỗi 5 phút
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleFollowUpCron() {
    try {
      const result = await this.followUpService.processFollowUps();
      if (result.processed > 0) {
        this.logger.log(
          `Cron Follow-up hoàn thành: Đã xử lý ${result.processed} hội thoại, gửi thành công ${result.sent}, thất bại ${result.failed}`,
        );
      }
    } catch (err: any) {
      this.logger.error(`Lỗi trong tiến trình Cron Follow-up: ${err?.message}`, err?.stack);
    }
  }
}

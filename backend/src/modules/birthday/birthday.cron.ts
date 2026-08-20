import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BirthdayService } from './birthday.service';
import { PrismaService } from '../../infra/prisma.service';

@Injectable()
export class BirthdayCron {
  private readonly logger = new Logger(BirthdayCron.name);

  constructor(
    private readonly birthdayService: BirthdayService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Chạy định kỳ mỗi 30 phút để quét và gửi tin chúc mừng sinh nhật theo giờ cấu hình của từng tenant
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async handleBirthdayCron() {
    // Lấy giờ hiện tại theo GMT+7 (Việt Nam)
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const vnTime = new Date(utc + 7 * 3600000);
    const currentHour = vnTime.getHours();
    const currentMinute = vnTime.getMinutes();

    // Lấy tất cả active tenants có birthday config
    const configs = await this.prisma.birthdayConfig.findMany({
      where: { isEnabled: true },
    });

    for (const cfg of configs) {
      // Parse sendHour (e.g. "08:00" -> hour 8)
      const parts = (cfg.sendHour || '08:00').split(':');
      const targetHour = parseInt(parts[0], 10);

      // Nếu đang trong khung giờ hẹn (ví dụ giờ 8h)
      if (currentHour === targetHour) {
        this.logger.log(`Kích hoạt gửi tin sinh nhật tự động cho tenant [${cfg.tenantId}] vào lúc ${currentHour}h`);
        await this.birthdayService.processTodayBirthdays(cfg.tenantId);
      }
    }
  }
}

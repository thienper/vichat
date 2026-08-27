import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../infra/prisma.service';
import { MailerService } from '../../../infra/mailer.service';

@Injectable()
export class EmailCronService {
  private readonly logger = new Logger(EmailCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  /**
   * Daily at 08:30 AM: Check tenants whose subscription or trial expires in 3 days
   */
  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async checkExpiringSubscriptions(): Promise<void> {
    try {
      const targetDateStart = new Date();
      targetDateStart.setDate(targetDateStart.getDate() + 3);
      targetDateStart.setHours(0, 0, 0, 0);

      const targetDateEnd = new Date(targetDateStart);
      targetDateEnd.setHours(23, 59, 59, 999);

      // Find tenants expiring in exactly 3 days
      const expiringTenants = await this.prisma.tenant.findMany({
        where: {
          isActive: true,
          paidUntil: { gte: targetDateStart, lte: targetDateEnd },
        },
        include: {
          package: true,
          users: {
            where: { role: { name: 'orgadmin' } },
            select: { email: true, displayName: true },
          },
        },
      });

      for (const tenant of expiringTenants) {
        for (const admin of tenant.users) {
          const subject = `[Cảnh báo] Gói dịch vụ ViChat của ${tenant.name} sẽ hết hạn trong 3 ngày`;
          const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
              <h2 style="color: #ea580c;">Thông báo sắp hết hạn gói cước ViChat</h2>
              <p>Xin chào <strong>${admin.displayName || 'Quý khách'}</strong>,</p>
              <p>Gói dịch vụ <strong>${tenant.package?.name?.toUpperCase() || 'PRO'}</strong> của doanh nghiệp <strong>${tenant.name}</strong> sẽ hết hạn vào ngày <strong>${tenant.paidUntil ? new Date(tenant.paidUntil).toLocaleDateString('vi-VN') : ''}</strong> (còn 3 ngày).</p>
              <p>Để không làm gián đoạn việc chăm sóc khách hàng và trả lời tự động AI, vui lòng truy cập mục <strong>Gói của tôi</strong> trên trang quản trị để gia hạn dịch vụ.</p>
              <div style="margin: 24px 0; text-align: center;">
                <a href="https://vichat.vn/dashboard/settings/payment" style="background: #7c3aed; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Gia Hạn Gói Dịch Vụ Ngay</a>
              </div>
              <p style="color: #64748b; font-size: 13px;">Trân trọng cảm ơn quý khách đã tin tưởng sử dụng nền tảng ViChat.</p>
            </div>
          `;

          await this.mailer.sendCustomEmail(admin.email, subject, html, 'ViChat Billing Alert');
        }
      }
    } catch (err) {
      this.logger.error('Error executing checkExpiringSubscriptions cron:', err);
    }
  }
}

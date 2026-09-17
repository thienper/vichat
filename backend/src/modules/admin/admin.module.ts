import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { MailerService } from '../../infra/mailer.service';
import { R2Service } from '../../infra/r2.service';
import { InboxModule } from '../inbox/inbox.module';
import { AuthModule } from '../auth/auth.module';

// Services
import { AdminAuditLogService } from './audit-log/admin-audit-log.service';
import { AdminAuthService } from './auth/admin-auth.service';
import { AdminDashboardService } from './dashboard/admin-dashboard.service';
import { AdminTenantService } from './tenant/admin-tenant.service';
import { AdminBannerService } from './banner/admin-banner.service';
import { AdminEmailService } from './email-campaign/admin-email.service';
import { EmailCronService } from './email-campaign/email-cron.service';
import { AdminAccountService } from './account/admin-account.service';
import { AdminBillingService } from './billing/admin-billing.service';
import { AdminNotificationService } from './notification/admin-notification.service';
import { AdminSystemService } from './system/admin-system.service';
import { AdminTicketService } from './ticket/admin-ticket.service';
import { AdminAiTemplateService } from './ai-template/admin-ai-template.service';
import { AdminDemoBookingService } from './demo-booking/admin-demo-booking.service';
import { AdminBlogService } from './blog/admin-blog.service';

// Controllers
import { AdminAuditLogController } from './audit-log/admin-audit-log.controller';
import { AdminAuthController } from './auth/admin-auth.controller';
import { AdminDashboardController } from './dashboard/admin-dashboard.controller';
import { AdminTenantController } from './tenant/admin-tenant.controller';
import { AdminBannerController } from './banner/admin-banner.controller';
import { BannerClientController } from './banner/banner-client.controller';
import { AdminEmailController } from './email-campaign/admin-email.controller';
import { AdminAccountController } from './account/admin-account.controller';
import { AdminBillingController } from './billing/admin-billing.controller';
import {
  AdminNotificationController,
  SystemNotificationClientController,
} from './notification/admin-notification.controller';
import { AdminSystemController } from './system/admin-system.controller';
import { AdminTicketController } from './ticket/admin-ticket.controller';
import {
  AdminAiTemplateController,
} from './ai-template/admin-ai-template.controller';
import {
  AiTemplateClientController,
} from './ai-template/ai-template-client.controller';
import { AdminDemoBookingController } from './demo-booking/admin-demo-booking.controller';
import { DemoBookingClientController } from './demo-booking/demo-booking-client.controller';
import { AdminBlogController } from './blog/admin-blog.controller';

// Phase 2B: Bull Board UI mount cho orgadmin debug queue realtime.
import { QueueAdminController } from './queue-admin.controller';

@Module({
  imports: [
    forwardRef(() => InboxModule),
    AuthModule, // Phase 2B: cung cấp JwtService cho QueueAdminController.authMiddleware
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'super-secret-key-change-in-production'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [
    AdminAuthController,
    AdminDashboardController,
    AdminTenantController,
    AdminBannerController,
    BannerClientController,
    AdminEmailController,
    AdminAccountController,
    AdminBillingController,
    AdminNotificationController,
    SystemNotificationClientController,
    AdminSystemController,
    AdminTicketController,
    AdminAuditLogController,
    AdminAiTemplateController,
    AiTemplateClientController,
    AdminDemoBookingController,
    DemoBookingClientController,
    QueueAdminController, // Phase 2B: Bull Board mount
    AdminBlogController,
  ],
  providers: [
    MailerService,
    AdminAuditLogService,
    AdminAuthService,
    AdminDashboardService,
    AdminTenantService,
    AdminBannerService,
    AdminEmailService,
    EmailCronService,
    AdminAccountService,
    AdminBillingService,
    AdminNotificationService,
    AdminSystemService,
    AdminTicketService,
    AdminAiTemplateService,
    R2Service,
    AdminDemoBookingService,
    AdminBlogService,
  ],
  exports: [
    AdminAuthService,
    AdminBannerService,
    AdminNotificationService,
    AdminAiTemplateService,
    AdminDemoBookingService,
    AdminBlogService,
  ],
})
export class AdminModule {}


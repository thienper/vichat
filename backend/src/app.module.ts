import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';

// Shared kernel
import { SharedModule } from './shared/shared.module';
import { JwtAuthGuard } from './shared/guards/jwt-auth.guard';
import { PrismaModule } from './infra/prisma.module';

// Module imports
import { AuthModule } from './modules/auth/auth.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { UserModule } from './modules/user/user.module';
import { ChannelModule } from './modules/channel/channel.module';
import { InboxModule } from './modules/inbox/inbox.module';
import { CustomerModule } from './modules/customer/customer.module';
import { AiModule } from './modules/ai/ai.module';
import { ProductModule } from './modules/product/product.module';
import { OrderModule } from './modules/order/order.module';
import { BroadcastModule } from './modules/broadcast/broadcast.module';
import { FollowUpModule } from './modules/follow-up/follow-up.module';
import { BirthdayModule } from './modules/birthday/birthday.module';
import { AppointmentModule } from './modules/appointment/appointment.module';
import { QuickReplyModule } from './modules/quick-reply/quick-reply.module';
import { TagModule } from './modules/tag/tag.module';
import { NotificationModule } from './modules/notification/notification.module';
import { ReportModule } from './modules/report/report.module';
import { RateLimitModule } from './modules/rate-limit/rate-limit.module';
import { PaymentModule } from './modules/payment/payment.module';
import { WatermarkModule } from './modules/watermark/watermark.module';
import { LandingModule } from './modules/landing/landing.module';
import { ArticleModule } from './modules/article/article.module';
import { StaffModule } from './modules/staff/staff.module';
import { StaffPerformanceModule } from './modules/staff-performance/staff-performance.module';
import { BusinessHoursModule } from './modules/business-hours/business-hours.module';
import { SlaModule } from './modules/sla/sla.module';
import { ReminderModule } from './modules/reminder/reminder.module';
import { AdminModule } from './modules/admin/admin.module';
import { TicketModule } from './modules/ticket/ticket.module';
import { PushModule } from './modules/push/push.module';
import { TranslationModule } from './modules/translation/translation.module';

import { ScheduleModule } from '@nestjs/schedule';
import { ScheduledMessageModule } from './modules/scheduled-message/scheduled-message.module';
import { PackageFeaturesModule } from './modules/package-features/package-features.module';
import { PackageFeatureGuard } from './modules/package-features/guards/package-feature.guard';
import { QueueModule } from './infra/queue/queue.module';

@Module({
  imports: [
    // Global config
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),

    // Shared kernel (JWT passport strategy, guards)
    SharedModule,
    // PrismaService global — mọi module đều inject được (singleton)
    PrismaModule,

    // Feature modules
    AuthModule,
    TenantModule,
    UserModule,
    ChannelModule,
    InboxModule,
    CustomerModule,
    AiModule,
    StaffModule,
    StaffPerformanceModule,
    BusinessHoursModule,
    SlaModule,
    ReminderModule,
    ProductModule,
    OrderModule,
    BroadcastModule,
    FollowUpModule,
    BirthdayModule,
    AppointmentModule,
    QuickReplyModule,
    TagModule,
    NotificationModule,
    ReportModule,
    RateLimitModule,
    PaymentModule,
    WatermarkModule,
    LandingModule,
    ArticleModule,
    ScheduledMessageModule,
    // Global registry — single source of truth cho feature flags & quotas
    PackageFeaturesModule,
    TicketModule,
    AdminModule,
    PushModule,
    // Dịch tin nhắn đa ngôn ngữ (DeepL & BullMQ)
    TranslationModule,
    // BullMQ wiring (webhook-ingest,
    // outbound-send queues). Feature flag BULLMQ_ENABLED=false để fallback cũ.
    QueueModule.forRootAsync(),
  ],
  providers: [
    // Global JWT auth — every route requires a valid token unless marked @Public()
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // Global Package Feature guard — enforces package feature flags on routes with @RequireFeature
    { provide: APP_GUARD, useClass: PackageFeatureGuard },
  ],
})
export class AppModule {}


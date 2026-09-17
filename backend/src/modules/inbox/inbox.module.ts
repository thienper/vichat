import { Module, forwardRef } from '@nestjs/common';
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';
import { InboxGateway } from './inbox.gateway';
import { OutboundProcessor } from './outbound.processor';
import { WebhookEventCleanupCron } from './webhook-event-cleanup.cron';
import { ChannelModule } from '../channel/channel.module';
import { StaffModule } from '../staff/staff.module';
import { TagModule } from '../tag/tag.module';
import { NotificationModule } from '../notification/notification.module';
import { BusinessHoursModule } from '../business-hours/business-hours.module';
import { SlaModule } from '../sla/sla.module';
import { AiModule } from '../ai/ai.module';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';

/**
 * Unified Inbox (hội thoại, tin nhắn, realtime WebSocket).
 *
 * Phase 1 (Webhook Production Architecture) bổ sung:
 * - OutboundProcessor: worker xử lý OUTBOUND_SEND_QUEUE (outbox pattern).
 * - WebhookEventCleanupCron: xóa WebhookEvent rows > 30 ngày.
 * - QueueModule (global) cung cấp BullMQ wiring — đã import ở app.module.ts.
 */
@Module({
  imports: [
    forwardRef(() => ChannelModule),
    forwardRef(() => StaffModule),
    forwardRef(() => TagModule),
    forwardRef(() => NotificationModule),
    BusinessHoursModule,
    forwardRef(() => SlaModule),
    forwardRef(() => AiModule),
  ],
  controllers: [InboxController],
  providers: [
    InboxService,
    InboxGateway,
    OutboundProcessor,
    WebhookEventCleanupCron,
    R2Service,
    MediaSignService,
  ],
  exports: [InboxService, InboxGateway, MediaSignService],
})
export class InboxModule {}
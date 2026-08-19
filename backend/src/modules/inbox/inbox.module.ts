import { Module, forwardRef } from '@nestjs/common';
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';
import { InboxGateway } from './inbox.gateway';
import { ChannelModule } from '../channel/channel.module';
import { StaffModule } from '../staff/staff.module';
import { TagModule } from '../tag/tag.module';
import { NotificationModule } from '../notification/notification.module';
import { BusinessHoursModule } from '../business-hours/business-hours.module';
import { SlaModule } from '../sla/sla.module';
import { AiModule } from '../ai/ai.module';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';

/**
 * Unified Inbox (hội thoại, tin nhắn, realtime WebSocket)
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
  providers: [InboxService, InboxGateway, PrismaService, R2Service, MediaSignService],
  exports: [InboxService, InboxGateway, MediaSignService],
})
export class InboxModule {}


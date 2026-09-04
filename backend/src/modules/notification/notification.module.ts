import { Module, forwardRef } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { InboxModule } from '../inbox/inbox.module';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Thông báo hệ thống, browser push
 */
@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [NotificationController],
  providers: [NotificationService, PrismaService],
  exports: [NotificationService],
})
export class NotificationModule {}

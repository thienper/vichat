import { Module, forwardRef } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { InboxModule } from '../inbox/inbox.module';

/**
 * Thông báo hệ thống, browser push
 */
@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [NotificationController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}

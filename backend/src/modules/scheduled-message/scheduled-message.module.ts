import { Module, forwardRef } from '@nestjs/common';
import { ScheduledMessageController } from './scheduled-message.controller';
import { ScheduledMessageService } from './scheduled-message.service';
import { ScheduledMessageCron } from './scheduled-message.cron';
import { InboxModule } from '../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [ScheduledMessageController],
  providers: [ScheduledMessageService, ScheduledMessageCron],
  exports: [ScheduledMessageService],
})
export class ScheduledMessageModule {}

import { Module, forwardRef } from '@nestjs/common';
import { BroadcastController } from './broadcast.controller';
import { BroadcastService } from './broadcast.service';
import { BroadcastCron } from './broadcast.cron';
import { InboxModule } from '../inbox/inbox.module';
import { RateLimitModule } from '../rate-limit/rate-limit.module';

/**
 * Phân hệ Tiếp thị & Gửi tin Hàng loạt (Broadcast Campaigns)
 */
@Module({
  imports: [forwardRef(() => InboxModule), RateLimitModule],
  controllers: [BroadcastController],
  providers: [BroadcastService, BroadcastCron],
  exports: [BroadcastService],
})
export class BroadcastModule {}

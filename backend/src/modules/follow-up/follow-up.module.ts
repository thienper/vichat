import { Module, forwardRef } from '@nestjs/common';
import { FollowUpController } from './follow-up.controller';
import { FollowUpService } from './follow-up.service';
import { FollowUpCron } from './follow-up.cron';
import { InboxModule } from '../inbox/inbox.module';
import { RateLimitModule } from '../rate-limit/rate-limit.module';

/**
 * Phân hệ Follow-up Tự động theo Kịch bản
 */
@Module({
  imports: [forwardRef(() => InboxModule), RateLimitModule],
  controllers: [FollowUpController],
  providers: [FollowUpService, FollowUpCron],
  exports: [FollowUpService],
})
export class FollowUpModule {}

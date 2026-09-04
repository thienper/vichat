import { Module, forwardRef } from '@nestjs/common';
import { BirthdayController } from './birthday.controller';
import { BirthdayService } from './birthday.service';
import { BirthdayCron } from './birthday.cron';
import { InboxModule } from '../inbox/inbox.module';
import { RateLimitModule } from '../rate-limit/rate-limit.module';

/**
 * Phân hệ Tự động gửi tin Chúc mừng Sinh nhật Khách hàng
 */
@Module({
  imports: [forwardRef(() => InboxModule), RateLimitModule],
  controllers: [BirthdayController],
  providers: [BirthdayService, BirthdayCron],
  exports: [BirthdayService],
})
export class BirthdayModule {}

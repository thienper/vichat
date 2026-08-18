import { forwardRef, Module } from '@nestjs/common';
import { SlaController } from './sla.controller';
import { SlaService } from './sla.service';
import { PrismaService } from '../../infra/prisma.service';
import { InboxModule } from '../inbox/inbox.module';

/**
 * P2 (SLA tracking + escalate) — cấu hình ngưỡng phản hồi đầu tiên + cron quét
 * vi phạm. Phụ thuộc InboxModule để lấy InboxGateway (bắn cảnh báo realtime);
 * InboxModule cũng cần SlaService (tính firstResponseDueAt lúc gán việc) nên
 * dùng forwardRef cả 2 chiều, giống pattern StaffModule/NotificationModule.
 */
@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [SlaController],
  providers: [SlaService, PrismaService],
  exports: [SlaService],
})
export class SlaModule {}

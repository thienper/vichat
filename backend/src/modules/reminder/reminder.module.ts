import { Module } from '@nestjs/common';
import { ReminderController } from './reminder.controller';
import { ReminderService } from './reminder.service';

/**
 * P2 (Task CRM độc lập — "Nhắc việc"). Độc lập hoàn toàn, không phụ thuộc
 * module nào khác (không dùng InboxGateway/notification — MVP chỉ hiện khi
 * người dùng tự mở trang, chưa có push realtime).
 */
@Module({
  controllers: [ReminderController],
  providers: [ReminderService],
  exports: [ReminderService],
})
export class ReminderModule {}

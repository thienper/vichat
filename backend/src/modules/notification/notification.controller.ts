import { Controller } from '@nestjs/common';
import { NotificationService } from './notification.service';

/**
 * Thông báo hệ thống, browser push
 */
@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  // TODO: Implement endpoints
}

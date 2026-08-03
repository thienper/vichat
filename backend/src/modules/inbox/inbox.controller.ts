import { Controller } from '@nestjs/common';
import { InboxService } from './inbox.service';

/**
 * Unified Inbox (hội thoại, tin nhắn, realtime)
 */
@Controller('inbox')
export class InboxController {
  constructor(private readonly inboxService: InboxService) {}

  // TODO: Implement endpoints
}

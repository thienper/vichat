import { Controller } from '@nestjs/common';
import { QuickReplyService } from './quick-reply.service';

/**
 * Mẫu trả lời nhanh
 */
@Controller('quick-reply')
export class QuickReplyController {
  constructor(private readonly quickReplyService: QuickReplyService) {}

  // TODO: Implement endpoints
}

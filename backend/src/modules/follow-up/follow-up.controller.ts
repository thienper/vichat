import { Controller } from '@nestjs/common';
import { FollowUpService } from './follow-up.service';

/**
 * Follow-up tự động theo kịch bản
 */
@Controller('follow-up')
export class FollowUpController {
  constructor(private readonly followUpService: FollowUpService) {}

  // TODO: Implement endpoints
}

import { Controller } from '@nestjs/common';
import { BroadcastService } from './broadcast.service';

/**
 * Gửi hàng loạt, remarketing, drip
 */
@Controller('broadcast')
export class BroadcastController {
  constructor(private readonly broadcastService: BroadcastService) {}

  // TODO: Implement endpoints
}

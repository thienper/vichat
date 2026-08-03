import { Controller } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service';

/**
 * Anti-ban, warmup, throttle
 */
@Controller('rate-limit')
export class RateLimitController {
  constructor(private readonly rateLimitService: RateLimitService) {}

  // TODO: Implement endpoints
}

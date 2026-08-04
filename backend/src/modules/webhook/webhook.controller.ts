import { Controller } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { Public } from '../../shared/decorators/public.decorator';

/**
 * Webhook inbound/outbound (công khai — gọi từ nền tảng, không phải user)
 */
@Public()
@Controller('webhook')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  // TODO: Implement endpoints
}

import { Controller } from '@nestjs/common';
import { WebhookService } from './webhook.service';

/**
 * Webhook inbound/outbound
 */
@Controller('webhook')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  // TODO: Implement endpoints
}

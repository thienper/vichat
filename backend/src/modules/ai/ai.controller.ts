import { Controller } from '@nestjs/common';
import { AiService } from './ai.service';

/**
 * AI engine: reply, learning, KB curate, sandbox
 */
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  // TODO: Implement endpoints
}

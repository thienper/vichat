import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { RequireFeature } from '../../package-features/decorators/require-feature.decorator';
import { GenerateMessageVariantsDto } from './dto/generate-message-variants.dto';
import { GenerateVariantsResult, MessageVariantsService } from './message-variants.service';

@Controller('ai/message-variants')
@UseGuards(JwtAuthGuard)
@RequireFeature('ai')
export class MessageVariantsController {
  constructor(private readonly messageVariantsService: MessageVariantsService) {}

  /** Dùng AI tạo N biến thể (khác chữ, cùng ý) của một tin nhắn để chống spam */
  @Post('generate')
  @HttpCode(HttpStatus.OK)
  generate(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: GenerateMessageVariantsDto,
  ): Promise<GenerateVariantsResult> {
    return this.messageVariantsService.generate(tenantId, dto);
  }
}

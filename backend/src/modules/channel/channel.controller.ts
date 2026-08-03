import { Controller } from '@nestjs/common';
import { ChannelService } from './channel.service';

/**
 * Quản lý kênh chat (Zalo, FB, Telegram)
 */
@Controller('channel')
export class ChannelController {
  constructor(private readonly channelService: ChannelService) {}

  // TODO: Implement endpoints
}

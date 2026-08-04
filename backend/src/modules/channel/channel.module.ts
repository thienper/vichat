import { Module, forwardRef } from '@nestjs/common';
import { ChannelController } from './channel.controller';
import { ChannelService } from './channel.service';
import { ChannelListenerService } from './channel-listener.service';
import { ZaloBridgeService } from './zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from './telegram-bridge/telegram-bridge.service';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { InboxModule } from '../inbox/inbox.module';

/**
 * Quản lý kênh chat (Zalo, Telegram, Facebook)
 */
@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [ChannelController],
  providers: [
    ChannelService,
    ChannelListenerService,
    ZaloBridgeService,
    TelegramBridgeService,
    PrismaService,
    R2Service,
  ],
  exports: [ChannelService, ChannelListenerService, ZaloBridgeService, TelegramBridgeService],
})
export class ChannelModule {}

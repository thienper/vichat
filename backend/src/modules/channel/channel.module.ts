import { Module, forwardRef } from '@nestjs/common';
import { ChannelController } from './channel.controller';
import { ChannelService } from './channel.service';
import { ChannelListenerService } from './channel-listener.service';
import { ZaloBridgeService } from './zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from './telegram-bridge/telegram-bridge.service';
import { FbBridgeService } from './fb-bridge/fb-bridge.service';
import { FbBridgeController } from './fb-bridge/fb-bridge.controller';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { InboxModule } from '../inbox/inbox.module';
import { StaffModule } from '../staff/staff.module';

/**
 * Quản lý kênh chat (Zalo, Telegram, Facebook)
 */
@Module({
  imports: [forwardRef(() => InboxModule), StaffModule],
  controllers: [ChannelController, FbBridgeController],
  providers: [
    ChannelService,
    ChannelListenerService,
    ZaloBridgeService,
    TelegramBridgeService,
    FbBridgeService,
    PrismaService,
    R2Service,
    MediaSignService,
  ],
  exports: [
    ChannelService,
    ChannelListenerService,
    ZaloBridgeService,
    TelegramBridgeService,
    FbBridgeService,
    MediaSignService,
  ],
})
export class ChannelModule {}

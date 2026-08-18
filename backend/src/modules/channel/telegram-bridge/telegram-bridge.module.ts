import { Module, forwardRef } from '@nestjs/common';
import { TelegramBridgeService } from './telegram-bridge.service';
import { TelegramListenerService } from './telegram-listener.service';
import { TelegramChannelBridge } from './telegram-channel.bridge';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { InboxModule } from '../../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  providers: [TelegramBridgeService, TelegramListenerService, TelegramChannelBridge, PrismaService, R2Service, MediaSignService],
  exports: [TelegramBridgeService, TelegramListenerService, TelegramChannelBridge],
})
export class TelegramBridgeModule {}

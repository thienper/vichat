import { Module, forwardRef } from '@nestjs/common';
import { ZaloBridgeService } from './zalo-bridge.service';
import { ZaloListenerService } from './zalo-listener.service';
import { ZaloChannelBridge } from './zalo-channel.bridge';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { InboxModule } from '../../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  providers: [ZaloBridgeService, ZaloListenerService, ZaloChannelBridge, PrismaService, R2Service, MediaSignService],
  exports: [ZaloBridgeService, ZaloListenerService, ZaloChannelBridge],
})
export class ZaloBridgeModule {}

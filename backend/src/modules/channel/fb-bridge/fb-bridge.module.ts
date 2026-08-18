import { Module, forwardRef } from '@nestjs/common';
import { FbBridgeService } from './fb-bridge.service';
import { FbBridgeController } from './fb-bridge.controller';
import { FbChannelBridge } from './fb-channel.bridge';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxModule } from '../../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [FbBridgeController],
  providers: [FbBridgeService, FbChannelBridge, PrismaService],
  exports: [FbBridgeService, FbChannelBridge],
})
export class FbBridgeModule {}

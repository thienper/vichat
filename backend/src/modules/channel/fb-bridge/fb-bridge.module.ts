import { Module, forwardRef } from '@nestjs/common';
import { FbBridgeService } from './fb-bridge.service';
import { FbBridgeController } from './fb-bridge.controller';
import { FbChannelBridge } from './fb-channel.bridge';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxModule } from '../../inbox/inbox.module';
import { IgBridgeModule } from '../ig-bridge/ig-bridge.module';
import { CommentAutoReplyModule } from '../comment-auto-reply/comment-auto-reply.module';

@Module({
  imports: [
    forwardRef(() => InboxModule),
    forwardRef(() => IgBridgeModule),
    CommentAutoReplyModule,
  ],
  controllers: [FbBridgeController],
  providers: [FbBridgeService, FbChannelBridge, PrismaService],
  exports: [FbBridgeService, FbChannelBridge],
})
export class FbBridgeModule {}


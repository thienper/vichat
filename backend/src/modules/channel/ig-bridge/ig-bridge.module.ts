import { Module, forwardRef } from '@nestjs/common';
import { IgBridgeService } from './ig-bridge.service';
import { IgBridgeController } from './ig-bridge.controller';
import { IgChannelBridge } from './ig-channel.bridge';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxModule } from '../../inbox/inbox.module';
import { CommentAutoReplyModule } from '../comment-auto-reply/comment-auto-reply.module';

@Module({
  imports: [forwardRef(() => InboxModule), CommentAutoReplyModule],
  controllers: [IgBridgeController],
  providers: [IgBridgeService, IgChannelBridge, PrismaService],
  exports: [IgBridgeService, IgChannelBridge],
})
export class IgBridgeModule {}

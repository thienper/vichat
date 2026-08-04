import { Module, forwardRef } from '@nestjs/common';
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';
import { ChannelModule } from '../channel/channel.module';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';

/**
 * Unified Inbox (hội thoại, tin nhắn, realtime)
 */
@Module({
  imports: [forwardRef(() => ChannelModule)],
  controllers: [InboxController],
  providers: [InboxService, PrismaService, R2Service],
  exports: [InboxService],
})
export class InboxModule {}

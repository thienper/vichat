import { Module } from '@nestjs/common';
import { QuickReplyController } from './quick-reply.controller';
import { QuickReplyService } from './quick-reply.service';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Mẫu trả lời nhanh
 */
@Module({
  controllers: [QuickReplyController],
  providers: [QuickReplyService, PrismaService],
  exports: [QuickReplyService],
})
export class QuickReplyModule {}

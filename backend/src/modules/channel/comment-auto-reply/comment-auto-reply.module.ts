import { Module } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { CommentAutoReplyService } from './comment-auto-reply.service';
import { CommentAutoReplyController } from './comment-auto-reply.controller';

@Module({
  controllers: [CommentAutoReplyController],
  providers: [CommentAutoReplyService, PrismaService],
  exports: [CommentAutoReplyService],
})
export class CommentAutoReplyModule {}

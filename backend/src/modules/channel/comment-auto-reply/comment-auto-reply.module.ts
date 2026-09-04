import { Module } from '@nestjs/common';
import { CommentAutoReplyService } from './comment-auto-reply.service';
import { CommentAutoReplyController } from './comment-auto-reply.controller';

@Module({
  controllers: [CommentAutoReplyController],
  providers: [CommentAutoReplyService],
  exports: [CommentAutoReplyService],
})
export class CommentAutoReplyModule {}

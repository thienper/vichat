import {
  Controller,
  Get,
  Put,
  Param,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { CommentAutoReplyService } from './comment-auto-reply.service';

@Controller('channels')
export class CommentAutoReplyController {
  constructor(
    private readonly commentAutoReplyService: CommentAutoReplyService,
  ) {}

  private async getTenantId(req: Request): Promise<string> {
    const user = (req as any).user;
    if (user?.tenantId) return user.tenantId;

    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
          if (payload?.tenantId) return payload.tenantId;
        }
      } catch {
        // Fall through
      }
    }

    throw new UnauthorizedException(
      'Không thể xác định tenant. Vui lòng đăng nhập lại.',
    );
  }

  /**
   * GET /channels/:channelId/comment-config
   * Lấy config auto-reply comment cho 1 channel.
   */
  @Get(':channelId/comment-config')
  async getConfig(
    @Req() req: Request,
    @Param('channelId') channelId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const config = await this.commentAutoReplyService.getConfig(tenantId, channelId);
    return config || {
      channelId,
      enabled: false,
      keywords: [],
      publicReply: '',
      privateReply: null,
    };
  }

  /**
   * PUT /channels/:channelId/comment-config
   * Tạo / cập nhật config auto-reply comment.
   */
  @Put(':channelId/comment-config')
  @HttpCode(HttpStatus.OK)
  async upsertConfig(
    @Req() req: Request,
    @Param('channelId') channelId: string,
    @Body()
    dto: {
      enabled?: boolean;
      keywords?: string[];
      publicReply?: string;
      privateReply?: string | null;
    },
  ) {
    const tenantId = await this.getTenantId(req);
    return this.commentAutoReplyService.upsertConfig(tenantId, channelId, dto);
  }
}

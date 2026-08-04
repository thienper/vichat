import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Query,
  Param,
  Req,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { InboxService } from './inbox.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { PrismaService } from '../../infra/prisma.service';

@Controller('inbox')
export class InboxController {
  constructor(
    private readonly inboxService: InboxService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Helper trích xuất tenantId từ JWT token hoặc fallback tenant
   */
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
      } catch {}
    }

    const tenant = await this.prisma.tenant.findFirst();
    if (tenant) return tenant.id;

    return 'default-tenant';
  }

  /**
   * GET /api/v1/inbox/conversations
   * Lấy danh sách hội thoại của tenant (Hỗ trợ lọc theo channelId, platform, search, filterTab, tagId)
   */
  @Get('conversations')
  async getConversations(
    @Req() req: Request,
    @Query('channelId') channelId?: string,
    @Query('platform') platform?: string,
    @Query('search') search?: string,
    @Query('filterTab') filterTab?: string,
    @Query('tagId') tagId?: string,
  ): Promise<ConversationResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.getConversations(tenantId, channelId, platform, search, filterTab, tagId);
  }

  /**
   * PATCH/PUT /api/v1/inbox/conversations/:id/toggle-pin
   * Ghim / Bỏ ghim cuộc hội thoại
   */
  @Patch('conversations/:id/toggle-pin')
  @Put('conversations/:id/toggle-pin')
  async togglePin(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<ConversationResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.togglePin(tenantId, conversationId);
  }

  /**
   * PATCH/PUT /api/v1/inbox/conversations/:id/toggle-mute
   * Tắt / Mở nhận tin nhắn cho riêng cuộc hội thoại này
   */
  @Patch('conversations/:id/toggle-mute')
  @Put('conversations/:id/toggle-mute')
  async toggleMute(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<ConversationResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.toggleMute(tenantId, conversationId);
  }

  /**
   * PATCH/PUT /api/v1/inbox/conversations/:id/tags
   * Cập nhật nhãn (tags) cho cuộc hội thoại
   */
  @Patch('conversations/:id/tags')
  @Put('conversations/:id/tags')
  async updateTags(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body('tags') tags: string[],
  ): Promise<ConversationResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.updateTags(tenantId, conversationId, tags || []);
  }

  /**
   * GET /api/v1/inbox/messages/:conversationId
   * Lấy lịch sử tin nhắn của cuộc hội thoại
   */
  @Get('messages/:conversationId')
  async getMessages(
    @Req() req: Request,
    @Param('conversationId') conversationId: string,
  ): Promise<MessageResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.getMessages(tenantId, conversationId);
  }

  /**
   * POST /api/v1/inbox/messages/send
   * Gửi tin nhắn phản hồi tới khách hàng
   */
  @Post('messages/send')
  @HttpCode(HttpStatus.OK)
  async sendMessage(
    @Req() req: Request,
    @Body() dto: SendMessageDto,
  ): Promise<MessageResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.sendMessage(tenantId, dto);
  }

  /**
   * POST /api/v1/inbox/upload
   * Upload hình ảnh/file lên Cloudflare R2
   */
  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadMedia(
    @UploadedFile() file: any,
  ): Promise<{ mediaUrl: string; key: string }> {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file để tải lên');
    }
    return this.inboxService.uploadMedia(file.buffer, file.originalname, file.mimetype);
  }
}

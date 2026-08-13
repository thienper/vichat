import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Query,
  Param,
  Delete,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { InboxService } from './inbox.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { Public } from '../../shared/decorators/public.decorator';
import { StaffService } from '../staff/staff.service';

@Controller('inbox')
export class InboxController {
  constructor(
    private readonly inboxService: InboxService,
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    @Inject(forwardRef(() => StaffService))
    private readonly staffService: StaffService,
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
   * Trả về actor (id, tenantId, role) phục vụ cho BR-04 scope trong service.
   * Nếu không có user (route public) thì trả về null — service sẽ KHÔNG áp scope
   * (giữ nguyên hành vi cũ cho tương thích).
   */
  private getActor(req: Request) {
    const user = (req as any).user;
    if (!user?.id || !user?.tenantId || !user?.role) return null;
    return {
      id: user.id as string,
      tenantId: user.tenantId as string,
      role: user.role as 'orgadmin' | 'manager' | 'staff',
    };
  }

  /**
   * Lấy danh sách channelId actor được phép truy cập.
   * Trả về `null` cho OrgAdmin (no filter) hoặc khi không có actor (public route).
   * Trả về `[]` cho Manager/Staff chưa được cấp channel nào (deny).
   */
  private async getAccessibleChannelIds(req: Request) {
    const actor = this.getActor(req);
    if (!actor) return null;
    return this.staffService.getAccessibleChannelIds(actor);
  }

  /**
   * GET /api/v1/inbox/conversations
   * Lấy danh sách hội thoại của tenant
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
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.getConversations(
      tenantId,
      channelId,
      platform,
      search,
      filterTab,
      tagId,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
    );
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
    const actor = this.getActor(req) ?? undefined;
    return this.inboxService.updateTags(tenantId, conversationId, tags || [], actor);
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
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.getMessages(
      tenantId,
      conversationId,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
    );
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
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.sendMessage(
      tenantId,
      dto,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
    );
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

  /**
   * GET /api/v1/inbox/media/*
   * Stream file hình ảnh/file đính kèm từ Cloudflare R2 về cho trình duyệt và Zalo/Telegram.
   * @Public(): trình duyệt tải qua thẻ <img src> (không kèm Authorization header) nên phải
   * miễn trừ JwtAuthGuard toàn cục — nếu không avatar/ảnh Telegram (đi qua proxy này) trả 401
   * và không hiển thị. Avatar Zalo thì URL thẳng từ CDN nên không bị ảnh hưởng.
   */
  @Public()
  @Get('media/*')
  async getMediaFile(@Req() req: Request, @Res() res: Response) {
    const key = (req.params as any)[0];
    if (!key) {
      throw new BadRequestException('File key không hợp lệ');
    }

    const file = await this.r2Service.getFile(key);
    if (!file) {
      throw new NotFoundException('Không tìm thấy file trên Cloudflare R2');
    }

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    return res.send(file.buffer);
  }

  /**
   * GET /api/v1/inbox/trash
   * Lấy danh sách cuộc hội thoại trong thùng rác (đã xóa mềm)
   */
  @Get('trash')
  async getTrashItems(@Req() req: Request): Promise<ConversationResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.getTrashItems(tenantId);
  }

  /**
   * DELETE /api/v1/inbox/conversations/:id
   * Xóa mềm cuộc hội thoại (và ẩn khỏi danh sách khách hàng CRM)
   */
  @Delete('conversations/:id')
  async softDeleteConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    await this.inboxService.softDeleteConversation(tenantId, conversationId);
    return { success: true, message: 'Đã chuyển cuộc hội thoại vào thùng rác' };
  }

  /**
   * POST /api/v1/inbox/conversations/:id/delete
   * Alias POST cho soft delete (frontend dùng POST)
   */
  @Post('conversations/:id/delete')
  @HttpCode(HttpStatus.OK)
  async softDeleteConversationPost(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    await this.inboxService.softDeleteConversation(tenantId, conversationId);
    return { success: true, message: 'Đã chuyển cuộc hội thoại vào thùng rác' };
  }

  /**
   * POST /api/v1/inbox/conversations/:id/restore
   * Khôi phục cuộc hội thoại từ thùng rác (và hiển thị lại khách hàng CRM)
   */
  @Post('conversations/:id/restore')
  async restoreConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    await this.inboxService.restoreConversation(tenantId, conversationId);
    return { success: true, message: 'Đã khôi phục cuộc hội thoại' };
  }

  /**
   * DELETE /api/v1/inbox/conversations/:id/permanent
   * Xóa vĩnh viễn (xóa cứng) sạch hết data cuộc hội thoại & khách hàng từ DB
   */
  @Delete('conversations/:id/permanent')
  async hardDeleteConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    await this.inboxService.hardDeleteConversation(tenantId, conversationId);
    return { success: true, message: 'Đã xóa vĩnh viễn dữ liệu cuộc hội thoại và khách hàng' };
  }

  /**
   * POST /api/v1/inbox/conversations/:id/permanent
   * Alias POST cho hard delete (frontend dùng POST)
   */
  @Post('conversations/:id/permanent')
  @HttpCode(HttpStatus.OK)
  async hardDeleteConversationPost(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    await this.inboxService.hardDeleteConversation(tenantId, conversationId);
    return { success: true, message: 'Đã xóa vĩnh viễn dữ liệu cuộc hội thoại và khách hàng' };
  }

  // ─── Assignment (BR-04) ──────────────────────────────────────

  /**
   * POST /api/v1/inbox/conversations/:id/assign
   * Body: { assigneeUserId: string | null }
   * OrgAdmin / Manager: gán tuỳ ý cho 1 user trong tenant.
   * Staff: chỉ được reassign conversation đang được gán cho mình (chuyển cho người khác).
   * Truyền null để bỏ gán (OrgAdmin/Manager only).
   */
  @Post('conversations/:id/assign')
  @HttpCode(HttpStatus.OK)
  async assignConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body('assigneeUserId') assigneeUserId: string | null,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.assignConversation(
      tenantId,
      conversationId,
      actor,
      assigneeUserId ?? null,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * POST /api/v1/inbox/conversations/:id/self-claim
   * Staff tự nhận 1 conversation chưa được gán cho ai.
   */
  @Post('conversations/:id/self-claim')
  @HttpCode(HttpStatus.OK)
  async selfClaimConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.selfClaimConversation(
      tenantId,
      conversationId,
      actor,
      accessibleChannelIds ?? undefined,
    );
  }
}

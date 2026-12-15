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
  UnauthorizedException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { InboxService } from './inbox.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { ToggleConversationAiDto } from './dto/toggle-conversation-ai.dto';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { Public } from '../../shared/decorators/public.decorator';
import { StaffService } from '../staff/staff.service';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('inbox')
export class InboxController {
  constructor(
    private readonly inboxService: InboxService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
    @Inject(forwardRef(() => StaffService))
    private readonly staffService: StaffService,
  ) {}

  /**
   * Helper trích xuất tenantId từ JWT token.
   *
   * P0 Security: Trước đây fallback về `tenant.findFirst()` hoặc string
   * `'default-tenant'` khi JWT decode fail → request không auth vẫn pass và
   * ghi vào data của tenant đầu tiên trong DB (cross-tenant data leak).
   * Bây giờ throw 401 nếu không có tenantId — caller phải bảo vệ route bằng
   * JwtAuthGuard hoặc truyền token hợp lệ.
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
      } catch {
        // Fall through to throw
      }
    }

    throw new UnauthorizedException(
      'Không thể xác định tenant. Vui lòng đăng nhập lại hoặc kiểm tra token.',
    );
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
   * Lấy danh sách hội thoại của tenant (có hỗ trợ phân trang limit/page)
   */
  @Get('conversations')
  async getConversations(
    @Req() req: Request,
    @Query('channelId') channelId?: string,
    @Query('platform') platform?: string,
    @Query('search') search?: string,
    @Query('filterTab') filterTab?: string,
    @Query('tagId') tagId?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ): Promise<ConversationResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    const take = limit ? Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100) : undefined;
    const skip = page && take ? (Math.max(parseInt(page, 10) || 1, 1) - 1) * take : undefined;
    return this.inboxService.getConversations(
      tenantId,
      channelId,
      platform,
      search,
      filterTab,
      tagId,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
      undefined,
      take,
      skip,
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
   * PATCH/PUT /api/v1/inbox/conversations/:id/toggle-ai
   * Bật / Tắt riêng Trợ lý AI cho cuộc hội thoại này
   */
  @Patch('conversations/:id/toggle-ai')
  @Put('conversations/:id/toggle-ai')
  async toggleAi(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body() dto: ToggleConversationAiDto,
  ): Promise<ConversationResponseDto> {
    const tenantId = await this.getTenantId(req);
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.toggleConversationAi(
      tenantId,
      conversationId,
      dto?.aiEnabled,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
    );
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
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.inboxService.updateTags(tenantId, conversationId, tags || [], actor);
  }

  /**
   * PATCH/PUT /api/v1/inbox/conversations/:id/read
   * Đánh dấu cuộc hội thoại đã đọc (reset unreadCount = 0)
   */
  @Patch('conversations/:id/read')
  @Put('conversations/:id/read')
  async markAsRead(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ): Promise<{ success: boolean }> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.markAsRead(tenantId, conversationId);
  }

  /**
   * GET /api/v1/inbox/messages/:conversationId
   * Lấy lịch sử tin nhắn của cuộc hội thoại (phân trang 20 tin nhắn/lần)
   */
  @Get('messages/:conversationId')
  async getMessages(
    @Req() req: Request,
    @Param('conversationId') conversationId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
    @Query('translationTarget') translationTarget?: string,
  ): Promise<{ messages: MessageResponseDto[]; hasMore: boolean }> {
    const tenantId = await this.getTenantId(req);
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    const take = limit ? Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100) : 20;
    return this.inboxService.getMessages(
      tenantId,
      conversationId,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
      take,
      before,
      translationTarget || 'VI',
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
   *
   * Giới hạn upload 25MB + whitelist MIME types. Trước đây FileInterceptor mặc
   * định nhận bất kỳ file nào → DoS / cost explosion (R2 bandwidth + backend RAM).
   *
   * URL trả về đã được ký HMAC (MediaSignService.signUrl) — frontend có thể
   * dùng trực tiếp làm `<img src>` không cần xử lý thêm.
   */
  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 25 * 1024 * 1024, // 25MB
        files: 1,
      },
      fileFilter: (_req, file, cb) => {
        // Whitelist MIME types phổ biến cho chat: image, video, audio, document
        const allowed =
          /^image\/(jpeg|jpg|png|gif|webp|heic|heif)$/.test(file.mimetype) ||
          /^video\/(mp4|webm|quicktime|3gpp)$/.test(file.mimetype) ||
          /^audio\/(mpeg|ogg|wav|aac|mp4|x-m4a|webm|amr)$/.test(file.mimetype) ||
          /^application\/(pdf|vnd\.ms-|vnd\.openxmlformats-)\S+$/.test(file.mimetype) || // PDF, Office
          file.mimetype === 'text/plain' ||
          file.mimetype === 'application/zip' ||
          file.mimetype === 'application/x-rar-compressed';

        if (!allowed) {
          return cb(
            new BadRequestException(
              `Định dạng file "${file.mimetype}" không được hỗ trợ. Cho phép: ảnh, video, audio, PDF, Office, ZIP.`,
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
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
   *
   * @Public() vì browser `<img>` không kèm Authorization header (xem memory
   * `inbox-media-endpoint-public`). Authorization thay thế: query `?exp=&sig=`
   * HMAC (xem `MediaSignService`). Mọi URL do backend tạo qua `MediaSignService.signUrl()`
   * đều có chữ ký — caller không có URL hợp lệ → 401.
   *
   * Cache-Control giảm từ 1 năm → 1 giờ + thêm ETag để browser revalidate khi
   * file thay đổi (vd Telegram avatar overwrite cùng key).
   */
  @Public()
  @Get('media/*')
  async getMediaFile(@Req() req: Request, @Res() res: Response) {
    const key = (req.params as any)[0];
    if (!key) {
      throw new BadRequestException('File key không hợp lệ');
    }

    // Verify HMAC signature — chống URL leak + cross-tenant access. Legacy URLs
    // (chưa có sig) sẽ bị reject; cần chạy backfill script để re-sign.
    const exp = req.query.exp;
    const sig = req.query.sig;
    if (!this.mediaSign.verify(key, exp, sig)) {
      throw new UnauthorizedException(
        'Media URL không hợp lệ hoặc đã hết hạn. Vui lòng tải lại cuộc hội thoại.',
      );
    }

    const file = await this.r2Service.getFile(key);
    if (!file) {
      throw new NotFoundException('Không tìm thấy file trên Cloudflare R2');
    }

    // ETag dựa trên SHA-256 của buffer (16 chars đầu). Khi file overwrite tại
    // cùng R2 key (vd Telegram avatar refresh), ETag đổi → browser refetch.
    const etag = require('crypto')
      .createHash('sha256')
      .update(file.buffer)
      .digest('hex')
      .slice(0, 16);
    if (req.headers['if-none-match'] === etag) {
      res.status(304);
      return res.end();
    }

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
    res.setHeader('ETag', etag);
    return res.send(file.buffer);
  }

  /**
   * GET /api/v1/inbox/trash
   * Lấy danh sách cuộc hội thoại trong thùng rác (đã xóa mềm)
   */
  @Get('trash')
  @RequireFeature('trash')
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
  @RequireFeature('trash')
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
  @RequireFeature('trash')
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
  @RequireFeature('trash')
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
   * Body: { assigneeUserId: string | null, reason?: string }
   * OrgAdmin / Manager: gán tuỳ ý cho 1 user trong tenant.
   * Staff: chỉ được reassign conversation đang được gán cho mình (chuyển cho người khác),
   *        và bắt buộc phải truyền `reason`.
   * Truyền null để bỏ gán (OrgAdmin/Manager only).
   */
  @Post('conversations/:id/assign')
  @HttpCode(HttpStatus.OK)
  async assignConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body('assigneeUserId') assigneeUserId: string | null,
    @Body('reason') reason?: string,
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
      reason,
    );
  }

  /**
   * GET /api/v1/inbox/conversations/unassigned
   * Hàng chờ "Chưa ai nhận" + nhân viên đủ điều kiện theo từng kênh (màn Giao việc).
   */
  @Get('conversations/unassigned')
  @RequireFeature('taskAssignment')
  async getUnassignedQueue(@Req() req: Request) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.getUnassignedQueue(tenantId, actor, accessibleChannelIds ?? undefined);
  }

  /**
   * POST /api/v1/inbox/conversations/bulk-assign
   * Body: { conversationIds: string[], assigneeUserId: string, reason?: string }
   * Giao 1 hoặc nhiều hội thoại chưa ai nhận cho 1 nhân viên (OrgAdmin/Manager).
   */
  @Post('conversations/bulk-assign')
  @RequireFeature('taskAssignment')
  @HttpCode(HttpStatus.OK)
  async bulkAssignConversations(
    @Req() req: Request,
    @Body('conversationIds') conversationIds: unknown,
    @Body('assigneeUserId') assigneeUserId: unknown,
    @Body('reason') reason?: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    if (
      !Array.isArray(conversationIds) ||
      !conversationIds.every((id) => typeof id === 'string') ||
      typeof assigneeUserId !== 'string'
    ) {
      throw new BadRequestException('conversationIds (string[]) và assigneeUserId (string) là bắt buộc');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.bulkAssignUnassigned(
      tenantId,
      actor,
      conversationIds as string[],
      assigneeUserId,
      accessibleChannelIds ?? undefined,
      reason,
    );
  }

  /**
   * GET /api/v1/inbox/conversations/:id/assignment-history
   * Lịch sử gán/chuyển/tự nhận/tự bỏ gán của 1 cuộc hội thoại (cũ → mới).
   */
  @Get('conversations/:id/assignment-history')
  async getAssignmentHistory(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.getAssignmentHistory(
      tenantId,
      conversationId,
      actor,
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

  /**
   * POST /api/v1/inbox/conversations/:id/lock
   * Khóa hội thoại VIP — chỉ orgadmin/manager.
   */
  @Post('conversations/:id/lock')
  @HttpCode(HttpStatus.OK)
  async lockConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.lockConversation(
      tenantId,
      conversationId,
      actor,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * POST /api/v1/inbox/conversations/:id/unlock
   */
  @Post('conversations/:id/unlock')
  @HttpCode(HttpStatus.OK)
  async unlockConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.unlockConversation(
      tenantId,
      conversationId,
      actor,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * PATCH /api/v1/inbox/conversations/:id/resolve
   * POST /api/v1/inbox/conversations/:id/resolve
   * Đánh dấu cuộc hội thoại đã hoàn tất hỗ trợ (Resolved) hoặc Mở lại (Re-open)
   */
  @Patch('conversations/:id/resolve')
  @HttpCode(HttpStatus.OK)
  async toggleResolveConversation(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body('isResolved') isResolved?: boolean,
  ) {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.inboxService.toggleResolveConversation(
      tenantId,
      conversationId,
      isResolved,
      actor,
      accessibleChannelIds ?? undefined,
    );
  }

  @Post('conversations/:id/resolve')
  @HttpCode(HttpStatus.OK)
  async toggleResolveConversationPost(
    @Req() req: Request,
    @Param('id') conversationId: string,
    @Body('isResolved') isResolved?: boolean,
  ) {
    return this.toggleResolveConversation(req, conversationId, isResolved);
  }

  // ── Message Actions ──────────────────────────────────────────

  /**
   * PATCH /api/v1/inbox/messages/:id/pin
   * Toggle ghim tin nhắn
   */
  @Patch('messages/:id/pin')
  async togglePinMessage(
    @Req() req: Request,
    @Param('id') messageId: string,
  ): Promise<{ id: string; isPinned: boolean }> {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.togglePinMessage(tenantId, messageId);
  }

  /**
   * PATCH /api/v1/inbox/messages/:id/revoke
   * Thu hồi tin nhắn (ẩn nội dung + thu hồi trên nền tảng gốc)
   */
  @Patch('messages/:id/revoke')
  async revokeMessage(
    @Req() req: Request,
    @Param('id') messageId: string,
  ): Promise<{ id: string; isRevoked: boolean }> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.inboxService.revokeMessage(tenantId, messageId, actor);
  }

  /**
   * DELETE /api/v1/inbox/messages/:id
   * Xóa tin nhắn (hard delete)
   */
  @Delete('messages/:id')
  async deleteMessage(
    @Req() req: Request,
    @Param('id') messageId: string,
  ): Promise<{ success: boolean }> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.inboxService.deleteMessage(tenantId, messageId, actor);
  }

  /**
   * POST /api/v1/inbox/messages/:id/react
   * Thêm/xóa reaction emoji trên tin nhắn
   */
  @Post('messages/:id/react')
  async reactToMessage(
    @Req() req: Request,
    @Param('id') messageId: string,
    @Body() body: { emoji: string },
  ): Promise<{ id: string; reactions: unknown[] }> {
    const tenantId = await this.getTenantId(req);
    const user = (req as any).user;
    // Yêu cầu đã xác thực user. Không fallback 'unknown' vì sẽ làm audit trail
    // reaction lệch (multiple users cùng id 'unknown' trộn lẫn).
    if (!user?.id) {
      throw new UnauthorizedException('Yêu cầu đăng nhập để react');
    }
    const userId = user.id;
    const userName = user.displayName || user.name || user.email || user.username || 'User';
    if (!body.emoji) throw new BadRequestException('Thiếu emoji');
    return this.inboxService.reactToMessage(tenantId, messageId, body.emoji, userId, userName);
  }

  /**
   * POST /api/v1/inbox/messages/forward
   * Chuyển tiếp tin nhắn sang 1 hoặc nhiều cuộc hội thoại
   */
  @Post('messages/forward')
  async forwardMessage(
    @Req() req: Request,
    @Body() body: { messageId: string; targetConversationIds: string[] },
  ): Promise<{ success: boolean; sentCount: number }> {
    const tenantId = await this.getTenantId(req);
    if (!body.messageId) throw new BadRequestException('Thiếu messageId');
    if (!body.targetConversationIds?.length) throw new BadRequestException('Thiếu danh sách cuộc hội thoại đích');
    return this.inboxService.forwardMessage(tenantId, body.messageId, body.targetConversationIds);
  }

  /**
   * POST /api/v1/inbox/conversations/:id/ai-suggest
   * Yêu cầu AI gợi ý câu trả lời theo ngữ cảnh cuộc trò chuyện (L1 Co-pilot On-Demand)
   */
  @Post('conversations/:id/ai-suggest')
  async generateAiSuggestion(
    @Req() req: Request,
    @Param('id') conversationId: string,
  ) {
    const tenantId = await this.getTenantId(req);
    return this.inboxService.generateAiSuggestion(tenantId, conversationId);
  }
}

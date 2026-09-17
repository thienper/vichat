import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  HttpCode,
  HttpStatus,
  Inject,
  ForbiddenException,
  forwardRef,
} from '@nestjs/common';
import { Request } from 'express';
import { ChannelService } from './channel.service';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from './dto/qr-session.dto';
import { ChannelResponseDto } from './dto/channel-response.dto';
import { ToggleAiDto } from './dto/toggle-ai.dto';
import { ToggleReceiveDto } from './dto/toggle-receive.dto';
import { ToggleReceiveGroupDto } from './dto/toggle-receive-group.dto';
import { PrismaService } from '../../infra/prisma.service';
import { StaffService } from '../staff/staff.service';

@Controller('channel')
export class ChannelController {
  constructor(
    private readonly channelService: ChannelService,
    private readonly prisma: PrismaService,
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

    // Fallback: Lấy tenant đầu tiên từ DB nếu có
    const tenant = await this.prisma.tenant.findFirst();
    if (tenant) return tenant.id;

    return 'default-tenant';
  }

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
   * GET /api/v1/channel?scope=all
   * Lấy danh sách kênh chat của tenant.
   *   - scope=all      → OrgAdmin/Manager xem tất cả (dùng cho modal Quyền kênh)
   *   - scope=undefined → OrgAdmin full, Manager/Staff chỉ thấy kênh mình có quyền
   */
  @Get()
  async getChannels(
    @Req() req: Request,
    @Query('scope') scope?: 'all',
  ): Promise<ChannelResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    const accessibleChannelIds = actor
      ? await this.staffService.getAccessibleChannelIds(actor)
      : null;
    return this.channelService.getChannels(tenantId, actor ?? undefined, accessibleChannelIds, scope);
  }

  /**
   * POST /api/v1/channel/zalo/qr
   * Khởi tạo phiên quét QR kết nối Zalo
   */
  @Post('zalo/qr')
  @HttpCode(HttpStatus.OK)
  async createZaloQrSession(@Req() req: Request): Promise<InitQrSessionResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.channelService.createZaloQrSession(tenantId);
  }

  /**
   * GET /api/v1/channel/zalo/qr/status/:sessionId
   * Poll trạng thái phiên quét QR Zalo
   */
  @Get('zalo/qr/status/:sessionId')
  getZaloQrStatus(@Param('sessionId') sessionId: string): QrSessionStatusResponseDto {
    return this.channelService.getZaloQrStatus(sessionId);
  }

  /**
   * GET /api/v1/channel/:id/zalo/friends
   * Lấy danh sách bạn bè Zalo của tài khoản
   */
  @Get(':id/zalo/friends')
  async getZaloFriends(
    @Req() req: Request,
    @Param('id') channelId: string,
  ): Promise<any[]> {
    const tenantId = await this.getTenantId(req);
    return this.channelService.getZaloFriends(tenantId, channelId);
  }

  /**
   * POST /api/v1/channel/telegram/qr
   * Khởi tạo phiên quét QR kết nối Telegram
   */
  @Post('telegram/qr')
  @HttpCode(HttpStatus.OK)
  async createTelegramQrSession(@Req() req: Request): Promise<InitQrSessionResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.channelService.createTelegramQrSession(tenantId);
  }

  /**
   * GET /api/v1/channel/telegram/qr/status/:sessionId
   * Poll trạng thái phiên quét QR Telegram
   */
  @Get('telegram/qr/status/:sessionId')
  getTelegramQrStatus(@Param('sessionId') sessionId: string): QrSessionStatusResponseDto {
    return this.channelService.getTelegramQrStatus(sessionId);
  }

  /**
   * PATCH/PUT /api/v1/channel/:id/toggle-receive
   * Bật/Tắt nhận tin nhắn thủ công (Mở nhận tin / Tắt nhận tin)
   */
  @Patch(':id/toggle-receive')
  @Put(':id/toggle-receive')
  async toggleReceive(
    @Req() req: Request,
    @Param('id') channelId: string,
    @Body() dto: ToggleReceiveDto,
  ): Promise<ChannelResponseDto> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.channelService.toggleReceive(tenantId, channelId, actor, dto);
  }

  /**
   * PATCH/PUT /api/v1/channel/:id/toggle-receive-group
   * Bật/Tắt nhận tin nhắn nhóm thủ công (Mở nhận tin nhóm / Tắt nhận tin nhóm)
   */
  @Patch(':id/toggle-receive-group')
  @Put(':id/toggle-receive-group')
  async toggleReceiveGroup(
    @Req() req: Request,
    @Param('id') channelId: string,
    @Body() dto: ToggleReceiveGroupDto,
  ): Promise<ChannelResponseDto> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.channelService.toggleReceiveGroup(tenantId, channelId, actor, dto);
  }

  /**
   * POST /api/v1/channel/check-all-status
   * Kiểm tra phiên đăng nhập thực tế của toàn bộ kênh trong tenant (Cập nhật connected / disconnected)
   */
  @Post('check-all-status')
  @HttpCode(HttpStatus.OK)
  async checkAllStatus(@Req() req: Request): Promise<ChannelResponseDto[]> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    const accessibleChannelIds = actor
      ? await this.staffService.getAccessibleChannelIds(actor)
      : null;
    return this.channelService.checkAllChannelsStatus(tenantId, actor ?? undefined, accessibleChannelIds);
  }

  /**
   * POST /api/v1/channel/:id/check-status
   * Kiểm tra phiên đăng nhập thực tế (Cập nhật connected / disconnected)
   */
  @Post(':id/check-status')
  @HttpCode(HttpStatus.OK)
  async checkStatus(
    @Req() req: Request,
    @Param('id') channelId: string,
  ): Promise<ChannelResponseDto> {
    const tenantId = await this.getTenantId(req);
    return this.channelService.checkChannelStatus(tenantId, channelId);
  }

  /**
   * DELETE /api/v1/channel/:id
   * Xóa / ngắt kết nối / làm sạch dữ liệu kênh chat
   * @param mode 'disconnect' | 'clear_data' | 'purge_all'
   */
  @Delete(':id')
  async deleteChannel(
    @Req() req: Request,
    @Param('id') channelId: string,
    @Query('mode') mode?: 'disconnect' | 'clear_data' | 'purge_all',
  ): Promise<{ success: boolean; message: string }> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.channelService.deleteChannel(tenantId, channelId, actor, mode || 'disconnect');
  }

  /**
   * PATCH/PUT /api/v1/channel/:id/toggle-ai
   * Bật/Tắt AI tự động cho kênh chat
   */
  @Patch(':id/toggle-ai')
  @Put(':id/toggle-ai')
  async toggleAi(
    @Req() req: Request,
    @Param('id') channelId: string,
    @Body() dto: ToggleAiDto,
  ): Promise<ChannelResponseDto> {
    const tenantId = await this.getTenantId(req);
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.channelService.toggleAi(tenantId, channelId, actor, dto);
  }
}

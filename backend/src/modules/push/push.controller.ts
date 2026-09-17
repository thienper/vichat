import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PushService } from './push.service';
import {
  PingPushDto,
  SubscribePushDto,
  TestPushDto,
  UnsubscribePushDto,
} from './push.dto';

interface AuthenticatedUser {
  id: string;
  tenantId: string;
  email: string;
  role: string;
}

@Controller('push')
@UseGuards(JwtAuthGuard)
export class PushController {
  constructor(private readonly pushService: PushService) {}

  /**
   * Lấy VAPID public key cho browser client đăng ký PushManager
   */
  @Get('config')
  getConfig(): { publicKey: string; isConfigured: boolean } {
    return this.pushService.getPublicKey();
  }

  /**
   * Lưu / Cập nhật endpoint subscription của thiết bị người dùng
   */
  @Post('subscribe')
  @HttpCode(HttpStatus.OK)
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubscribePushDto,
  ): Promise<{ success: boolean; id: string }> {
    return this.pushService.subscribe(user.id, user.tenantId, dto);
  }

  /**
   * Hủy đăng ký push subscription
   */
  @Post('unsubscribe')
  @HttpCode(HttpStatus.OK)
  async unsubscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UnsubscribePushDto,
  ): Promise<{ success: boolean }> {
    return this.pushService.unsubscribe(user.id, dto.endpoint);
  }

  /**
   * Heartbeat ping mỗi 30s khi app/tab đang active
   */
  @Post('ping')
  @HttpCode(HttpStatus.OK)
  async ping(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PingPushDto,
  ): Promise<{ success: boolean }> {
    return this.pushService.ping(user.id, dto.endpoint);
  }

  /**
   * Endpoint gửi thử nghiệm Web Push cho chính tài khoản đang đăng nhập
   */
  @Post('test')
  @HttpCode(HttpStatus.OK)
  async testPush(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: TestPushDto,
  ): Promise<{ success: boolean; result: { total: number; sent: number; failed: number } }> {
    const summary = await this.pushService.sendToUser(user.id, {
      title: dto.title || '🔔 VieChat Notification Test',
      body: dto.body || 'Hệ thống thông báo đẩy Web Push VAPID đang hoạt động chuẩn xác!',
      url: dto.url || '/dashboard',
      icon: '/images/logo-vichat-Photoroom.png',
      badgeCount: 1,
    });

    return {
      success: summary.sent > 0 || summary.total === 0,
      result: {
        total: summary.total,
        sent: summary.sent,
        failed: summary.failed,
      },
    };
  }
}

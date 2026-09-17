import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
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
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubscribePushDto,
  ): Promise<{ success: boolean; id: string; endpointToken: string }> {
    const result = await this.pushService.subscribe(user.id, user.tenantId, dto);
    const endpointToken = this.pushService.generateEndpointToken(dto.endpoint);
    return { ...result, endpointToken };
  }

  /**
   * Hủy đăng ký push subscription
   */
  @Post('unsubscribe')
  @UseGuards(JwtAuthGuard)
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
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async ping(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PingPushDto,
  ): Promise<{ success: boolean }> {
    return this.pushService.ping(user.id, dto.endpoint);
  }

  /**
   * Lấy endpoint token cho subscription hiện tại (để SW dùng fetch unread-summary)
   */
  @Post('endpoint-token')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  getEndpointToken(
    @Body() dto: PingPushDto,
  ): { token: string } {
    const token = this.pushService.generateEndpointToken(dto.endpoint);
    return { token };
  }

  /**
   * Endpoint gửi thử nghiệm Web Push cho chính tài khoản đang đăng nhập
   */
  @Post('test')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async testPush(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: TestPushDto,
  ): Promise<{ success: boolean; result: { total: number; sent: number; failed: number }; diagnostics?: Array<{ endpoint: string; httpCode: number }> }> {
    // Lấy tất cả subscription endpoints của user
    const endpoints = await this.pushService.getUserEndpoints(user.id);

    if (endpoints.length === 0) {
      return {
        success: false,
        result: { total: 0, sent: 0, failed: 0 },
        diagnostics: [],
      };
    }

    // Gửi payloadless push tới từng endpoint, trả HTTP code THẬT (giống Zenbox SendPayloadlessDiag)
    const diagnostics: Array<{ endpoint: string; httpCode: number }> = [];
    let sent = 0;
    let failed = 0;

    for (const endpoint of endpoints) {
      const httpCode = await this.pushService.sendPayloadlessDiag(endpoint);
      diagnostics.push({
        endpoint: endpoint.slice(0, 60) + '...',
        httpCode,
      });
      if (httpCode >= 200 && httpCode < 300) {
        sent++;
      } else {
        failed++;
      }
    }

    return {
      success: sent > 0,
      result: { total: endpoints.length, sent, failed },
      diagnostics,
    };
  }

  // ──────────────────────────────────────────────────────────────────────
  // PUBLIC ENDPOINT — SW fetch khi nhận payloadless push
  // Xác thực qua endpoint + HMAC token (không cần JWT)
  // ──────────────────────────────────────────────────────────────────────

  /**
   * SW gọi endpoint này sau khi nhận payloadless push để lấy nội dung
   * thông báo (tên người gửi, nội dung tin, số chưa đọc).
   * KHÔNG cần JWT — xác thực bằng push endpoint + HMAC token.
   */
  @Get('unread-summary')
  async getUnreadSummary(
    @Query('endpoint') endpoint: string,
    @Query('token') token: string,
  ): Promise<{ total: number; latest: { title: string; body: string; convId: string } | null }> {
    if (!endpoint || !token) {
      return { total: 0, latest: null };
    }

    try {
      const isValid = this.pushService.validateEndpointToken(endpoint, token);
      if (!isValid) {
        return { total: 0, latest: null };
      }
    } catch {
      return { total: 0, latest: null };
    }

    const sub = await this.pushService.findUserByEndpoint(endpoint);
    if (!sub) {
      return { total: 0, latest: null };
    }

    return this.pushService.getUnreadSummary(sub.userId, sub.tenantId);
  }
}

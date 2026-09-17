import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  Req,
  Res,
  HttpStatus,
  All,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { Request, Response } from 'express';
import { IgBridgeService } from './ig-bridge.service';
import { Public } from '../../../shared/decorators/public.decorator';
import { WEBHOOK_INGEST_QUEUE, WEBHOOK_JOB } from '../../../infra/queue/queue.constants';

@Public()
@Controller('channels/ig-bridge')
export class IgBridgeController {
  private readonly logger = new Logger(IgBridgeController.name);

  constructor(
    private readonly igBridgeService: IgBridgeService,
    private readonly configService: ConfigService,
    /**
     * Phase 1: webhook-ingest queue. Có thể undefined nếu BULLMQ_ENABLED=false
     * hoặc nếu QueueModule không wire queue → fallback về inline `.catch()` cũ.
     */
    @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQueue?: Queue,
  ) {}

  /**
   * Phase 1 kill switch: trả về true nếu cả config flag + queue đều sẵn sàng.
   * Khi false → caller dùng legacy inline `.catch()` (backward compat).
   */
  private get bullmqEnabled(): boolean {
    return this.configService.get<string>('BULLMQ_ENABLED', 'true') === 'true';
  }

  /**
   * Trích xuất tenantId từ JWT token (giống FbBridgeController).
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
   * GET /channels/ig-bridge/auth-url
   * Sinh OAuth URL kết nối Instagram Business (qua Facebook Login)
   */
  @Get('auth-url')
  async getAuthUrl(
    @Req() req: Request,
    @Query('displayName') displayName?: string,
  ): Promise<{ authUrl: string }> {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.igBridgeService.getAuthUrl(tenantId, displayName);
    return { authUrl };
  }

  /**
   * POST /channels/ig-bridge/auth-url
   */
  @Post('auth-url')
  async postAuthUrl(
    @Req() req: Request,
    @Body() body: { displayName?: string },
  ): Promise<{ authUrl: string }> {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.igBridgeService.getAuthUrl(tenantId, body?.displayName);
    return { authUrl };
  }

  /**
   * GET /channels/ig-bridge/direct-auth-url
   * Sinh OAuth URL đăng nhập trực tiếp từ Instagram (Instagram Login for Business)
   */
  @Get('direct-auth-url')
  async getDirectAuthUrl(
    @Req() req: Request,
    @Query('displayName') displayName?: string,
  ): Promise<{ authUrl: string }> {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.igBridgeService.getDirectAuthUrl(tenantId, displayName);
    return { authUrl };
  }

  /**
   * POST /channels/ig-bridge/direct-auth-url
   */
  @Post('direct-auth-url')
  async postDirectAuthUrl(
    @Req() req: Request,
    @Body() body: { displayName?: string },
  ): Promise<{ authUrl: string }> {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.igBridgeService.getDirectAuthUrl(tenantId, body?.displayName);
    return { authUrl };
  }

  /**
   * GET /channels/ig-bridge/test/:id
   * Test trạng thái kết nối IG Business Account cụ thể
   */
  @Get('test/:id')
  async testIgConfig(@Req() req: Request, @Query('channelId') queryChannelId?: string): Promise<unknown> {
    const tenantId = await this.getTenantId(req);
    const id = (req as any).params?.id || queryChannelId;
    return this.igBridgeService.testIgConfig(tenantId, id);
  }

  /**
   * POST /channels/ig-bridge/discover
   * Tự dò Instagram Business Account từ các Facebook Pages đã kết nối.
   * Không cần OAuth mới — dùng Page Token đã lưu sẵn trong DB.
   */
  @Post('discover')
  async discoverFromExistingPages(@Req() req: Request): Promise<unknown> {
    const tenantId = await this.getTenantId(req);
    return this.igBridgeService.discoverFromExistingPages(tenantId);
  }

  /**
   * ALL /channels/ig-bridge/direct-callback
   * Xử lý OAuth Callback khi người dùng đăng nhập trực tiếp bằng Instagram.
   */
  @All('direct-callback')
  async handleDirectCallback(@Req() req: Request, @Res() res: Response): Promise<void> {
    const code = req.query.code as string;
    const state = req.query.state as string;

    if (code) {
      try {
        const result = await this.igBridgeService.handleDirectOAuthCallback(code, state || '');
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Liên kết Instagram thành công</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #16a34a; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>✓ Kết nối Instagram thành công!</h2>
                <p>${result.message}</p>
                <p>Cửa sổ này sẽ tự động đóng trong giây lát...</p>
              </div>
              <script>
                try {
                  if (window.opener) {
                    window.opener.postMessage({ type: 'IG_AUTH_SUCCESS', count: ${result.addedAccountsCount} }, '*');
                  }
                } catch(e) {}
                setTimeout(function() {
                  window.close();
                }, 1500);
              </script>
            </body>
          </html>
        `;
        res.status(HttpStatus.OK).send(html);
        return;
      } catch (err: any) {
        const errorHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Lỗi kết nối Instagram</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #dc2626; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>❌ Kết nối Instagram thất bại</h2>
                <p>${err?.message || 'Có lỗi xảy ra khi xác thực trực tiếp Instagram'}</p>
              </div>
            </body>
          </html>
        `;
        res.status(HttpStatus.BAD_REQUEST).send(errorHtml);
        return;
      }
    }

    res.status(HttpStatus.OK).send('OK');
  }

  /**
   * ALL /channels/ig-bridge/callback
   * Xử lý OAuth Redirect + Webhook verification + Webhook incoming từ Instagram.
   */
  @All('callback')
  async handleCallback(@Req() req: Request, @Res() res: Response): Promise<void> {
    // 1. Webhook verification từ Meta
    const hubMode = req.query['hub.mode'] || req.query['hub_mode'];
    const hubVerifyToken = req.query['hub.verify_token'] || req.query['hub_verify_token'];
    const hubChallenge = req.query['hub.challenge'] || req.query['hub_challenge'];

    if (hubMode === 'subscribe' && hubChallenge) {
      const expectedToken = (process.env.FB_VERIFY_TOKEN || '').split('#')[0].trim();
      if (expectedToken && hubVerifyToken !== expectedToken) {
        this.logger.warn(`IG Webhook verification failed: verify_token mismatch (got="${hubVerifyToken}", expected="${expectedToken}")`);
        res.status(HttpStatus.FORBIDDEN).send('Verify token mismatch');
        return;
      }
      this.logger.log(`IG Webhook verification success — challenge responded`);
      res.status(HttpStatus.OK).send(String(hubChallenge));
      return;
    }

    // 2. OAuth Callback (query param `code`)
    const code = req.query.code as string;
    const state = req.query.state as string;

    if (code) {
      try {
        const result = await this.igBridgeService.handleOAuthCallback(code, state || '');
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Liên kết Instagram thành công</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #16a34a; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>✓ Kết nối Instagram thành công!</h2>
                <p>${result.message}</p>
                <p>Cửa sổ này sẽ tự động đóng trong giây lát...</p>
              </div>
              <script>
                try {
                  if (window.opener) {
                    window.opener.postMessage({ type: 'IG_AUTH_SUCCESS', count: ${result.addedAccountsCount} }, '*');
                  }
                } catch(e) {}
                setTimeout(function() {
                  window.close();
                }, 1500);
              </script>
            </body>
          </html>
        `;
        res.status(HttpStatus.OK).send(html);
        return;
      } catch (err: any) {
        const errorHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Lỗi kết nối Instagram</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #dc2626; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>❌ Kết nối Instagram thất bại</h2>
                <p>${err?.message || 'Có lỗi xảy ra khi xác thực Instagram'}</p>
              </div>
            </body>
          </html>
        `;
        res.status(HttpStatus.BAD_REQUEST).send(errorHtml);
        return;
      }
    }

    // 3. Webhook POST từ Instagram (incoming messages)
    if (req.method === 'POST') {
      this.logger.log(`[IG Controller] 📩 Nhận Webhook POST: ${JSON.stringify(req.body)}`);
      res.status(HttpStatus.OK).send('EVENT_RECEIVED');

      // Phase 1 (Webhook Production Architecture): Enqueue job để worker xử lý.
      // Fix F1: IG controller cũng phải enqueue y hệt FB — cùng Meta hub, cùng
      // risk mất message khi server restart giữa xử lý.
      // Fallback về inline `.catch()` nếu BULLMQ_ENABLED=false hoặc queue không wire.
      if (this.bullmqEnabled && this.webhookQueue) {
        this.webhookQueue.add(WEBHOOK_JOB.PROCESS_IG_EVENT, req.body).catch((err) => {
          this.logger.error(
            `[IG Controller] Không enqueue được webhook job: ${err?.message || err}. ` +
            `Fallback về inline xử lý (có thể mất message nếu server restart).`,
          );
          this.igBridgeService.handleIncomingWebhook(req.body).catch((e) => {
            this.logger.error(`Lỗi xử lý IG webhook (fallback): ${e?.message || e}`);
          });
        });
      } else {
        // Legacy path (BULLMQ_ENABLED=false hoặc queue chưa wire): inline .catch().
        this.igBridgeService.handleIncomingWebhook(req.body).catch((err) => {
          this.logger.error(`Lỗi xử lý IG webhook: ${err?.message || err}`);
        });
      }
      return;
    }

    res.status(HttpStatus.OK).send('OK');
  }
}

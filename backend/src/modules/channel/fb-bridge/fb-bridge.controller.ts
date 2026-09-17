import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  All,
  Logger,
  UnauthorizedException,
  Optional,
  Inject,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';
import type { Queue } from 'bull';
import { Request, Response } from 'express';
import { FbBridgeService } from './fb-bridge.service';
import { IgBridgeService } from '../ig-bridge/ig-bridge.service';
import { Public } from '../../../shared/decorators/public.decorator';
import {
  WEBHOOK_INGEST_QUEUE,
  WEBHOOK_JOB,
} from '../../../infra/queue/queue.constants';

@Public()
@Controller('channels/fb-bridge')
export class FbBridgeController {
  private readonly logger = new Logger(FbBridgeController.name);

  constructor(
    private readonly fbBridgeService: FbBridgeService,
    private readonly configService: ConfigService,
    @Optional() @Inject(IgBridgeService)
    private readonly igBridgeService?: IgBridgeService,
    /**
     * Phase 1: webhook-ingest queue. Có thể undefined nếu QueueModule không wire
     * → fallback về inline `.catch()` cũ.
     */
    @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQueue?: Queue,
  ) {}

  /**
   * Phase 1 kill switch: BULLMQ_ENABLED=false → caller dùng legacy inline path.
   * Lưu ý: BullModule vẫn wire queue (workers vẫn chạy nhưng idle). Caller quyết
   * định có enqueue hay không dựa trên flag này.
   */
  private get bullmqEnabled(): boolean {
    return this.configService.get<string>('BULLMQ_ENABLED', 'true') === 'true';
  }

  /**
   * Helper trích xuất tenantId từ JWT token.
   *
   * P0 Security: Trước đây fallback về `tenant.findFirst()` hoặc string
   * `'default-tenant'` → cross-tenant data leak. Bây giờ throw 401 nếu thiếu.
   * Lưu ý: callback POST (incoming webhook) sẽ không có JWT — nó vẫn dùng
   * resolver khác (lookup FB channel theo `pageId`), không gọi hàm này.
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
   * GET /channels/fb-bridge/auth-url
   * Sinh OAuth URL kết nối Facebook
   */
  @Get('auth-url')
  async getAuthUrl(
    @Req() req: Request,
    @Query('displayName') displayName?: string,
    @Query('purpose') purpose?: string,
    @Query('note') note?: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.fbBridgeService.getAuthUrl(tenantId, displayName, purpose, note);
    return { authUrl };
  }

  /**
   * POST /channels/fb-bridge/auth-url
   */
  @Post('auth-url')
  async postAuthUrl(
    @Req() req: Request,
    @Body() body: { displayName?: string; purpose?: string; note?: string },
  ) {
    const tenantId = await this.getTenantId(req);
    const authUrl = await this.fbBridgeService.getAuthUrl(
      tenantId,
      body?.displayName,
      body?.purpose,
      body?.note,
    );
    return { authUrl };
  }

  /**
   * GET /channels/fb-bridge/test-app
   * Test cấu hình App Meta + Webhook global
   */
  @Get('test-app')
  async testAppConfig() {
    return this.fbBridgeService.testAppConfig();
  }

  /**
   * GET /channels/fb-bridge/test-page/:id
   * Test trạng thái & quyền hạn của Page cụ thể
   */
  @Get('test-page/:id')
  async testPageConfig(@Req() req: Request, @Query('channelId') queryChannelId?: string) {
    const tenantId = await this.getTenantId(req);
    const id = (req as any).params?.id || queryChannelId;
    return this.fbBridgeService.testPageConfig(tenantId, id);
  }

  /**
   * ALL /channels/fb-bridge/callback
   * Đường dẫn xử lý 2 việc:
   * 1. OAuth Redirect Callback từ Facebook (khi có parameter ?code=...)
   * 2. Webhook verification & incoming events từ Facebook (khi có ?hub.mode=... hoặc POST body)
   */
  @All('callback')
  async handleCallback(@Req() req: Request, @Res() res: Response) {
    // 1. Kiểm tra Webhook verification từ Meta
    const hubMode = req.query['hub.mode'] || req.query['hub_mode'];
    const hubVerifyToken = req.query['hub.verify_token'] || req.query['hub_verify_token'];
    const hubChallenge = req.query['hub.challenge'] || req.query['hub_challenge'];

    if (hubMode === 'subscribe' && hubChallenge) {
      return res.status(HttpStatus.OK).send(String(hubChallenge));
    }

    // 2. Kiểm tra OAuth Callback khi Facebook chuyển hướng về có query param `code`
    const code = req.query.code as string;
    const state = req.query.state as string;

    if (code) {
      try {
        const result = await this.fbBridgeService.handleOAuthCallback(code, state || '');
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Liên kết Facebook thành công</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #16a34a; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>✓ Kết nối thành công!</h2>
                <p>${result.message}</p>
                <p>Cửa sổ này sẽ tự động đóng trong giây lát...</p>
              </div>
              <script>
                try {
                  if (window.opener) {
                    window.opener.postMessage({ type: 'FB_AUTH_SUCCESS', count: ${result.addedPagesCount} }, '*');
                  }
                } catch(e) {}
                setTimeout(function() {
                  window.close();
                }, 1500);
              </script>
            </body>
          </html>
        `;
        return res.status(HttpStatus.OK).send(html);
      } catch (err: any) {
        const errorHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8" />
              <title>Lỗi kết nối Facebook</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
                h2 { color: #dc2626; margin-top: 0; }
                p { color: #475569; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="card">
                <h2>❌ Kết nối thất bại</h2>
                <p>${err?.message || 'Có lỗi xảy ra khi xác thực Facebook'}</p>
              </div>
            </body>
          </html>
        `;
        return res.status(HttpStatus.BAD_REQUEST).send(errorHtml);
      }
    }

    // 3. Xử lý tin nhắn đến (Webhook POST từ Facebook / Instagram)
    //    QUAN TRỌNG: Trả 200 NGAY LẬP TỨC để tránh Meta retry (timeout 5s).
    //    Xử lý payload bất đồng bộ phía sau.
    if (req.method === 'POST') {
      this.logger.log(`[FB/IG Controller] 📩 Nhận Webhook POST (object=${req.body?.object}): ${JSON.stringify(req.body)}`);
      res.status(HttpStatus.OK).send('EVENT_RECEIVED');

      // Phase 1 (Webhook Production Architecture): Enqueue job để worker xử lý.
      // Fallback về inline `.catch()` nếu BULLMQ_ENABLED=false.
      const isInstagram = req.body?.object === 'instagram' && this.igBridgeService;
      const jobName = isInstagram ? WEBHOOK_JOB.PROCESS_IG_EVENT : WEBHOOK_JOB.PROCESS_FB_EVENT;
      const targetService = isInstagram ? this.igBridgeService! : this.fbBridgeService;

      if (this.bullmqEnabled && this.webhookQueue) {
        // Phase 1 path: durable queue với retry + idempotency qua DB.
        this.webhookQueue.add(jobName, req.body, {
          // Không set jobId vì cùng payload có thể retry nhiều lần với content khác nhau.
          // Idempotency thật sự nằm trong `tryReserveEventId` của service (DB unique constraint).
        }).catch((err) => {
          this.logger.error(
            `[FB/IG Controller] Không enqueue được webhook job: ${err?.message || err}. ` +
            `Fallback về inline xử lý (có thể mất message nếu server restart).`,
          );
          targetService.handleIncomingWebhook(req.body).catch((e) => {
            this.logger.error(`Lỗi xử lý ${isInstagram ? 'IG' : 'FB'} webhook (fallback): ${e?.message || e}`);
          });
        });
      } else {
        // Legacy path (BULLMQ_ENABLED=false): inline .catch() — giữ cho backward compat.
        targetService.handleIncomingWebhook(req.body).catch((err) => {
          this.logger.error(`Lỗi xử lý ${isInstagram ? 'IG' : 'FB'} webhook: ${err?.message || err}`);
        });
      }
      return;
    }

    return res.status(HttpStatus.OK).send('OK');
  }
}

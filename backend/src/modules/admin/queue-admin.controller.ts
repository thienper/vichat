import { Injectable, Controller, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { InjectQueue } from '@nestjs/bull';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Queue } from 'bull';
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import {
  WEBHOOK_INGEST_QUEUE,
  OUTBOUND_SEND_QUEUE,
} from '../../infra/queue/queue.constants';

/**
 * Phase 2B: Bull Board mount cho orgadmin debug queue realtime.
 *
 * Mount ở path `/admin/queues` (NGOÀI global prefix `/api/v1` vì bull-board là
 * Express middleware trực tiếp, không đi qua NestJS controller + global prefix).
 *
 * Auth: JWT + role check inline (orgadmin / superadmin / super_admin). Lý do
 * không dùng @UseGuards(JwtAuthGuard, RolesGuard): Bull Board router là
 * Express middleware, không bound vào NestJS guard pipeline.
 *
 * F-6: IP allowlist — đọc `BULL_BOARD_ALLOWED_IPS` (comma-separated CIDR/glob).
 * Mặc định deny all nếu env var không set (fail-safe). Production nên đặt:
 *   BULL_BOARD_ALLOWED_IPS="10.0.0.0/8,127.0.0.1,::1"
 * hoặc chỉ expose behind VPN / internal ALB.
 *
 * Payload Bull Board có thể lộ content message + recipient IDs — cân nhắc
 * redaction nếu expose bên ngoài trusted network.
 */
@Controller('admin/queues')
export class QueueAdminController implements OnModuleInit {
  /**
   * F-6: danh sách IP/CIDR được phép truy cập Bull Board. Parse từ env một lần
   * ở constructor. Mặc định rỗng → deny all trừ localhost (127.0.0.1, ::1) để
   * dev/test còn truy cập được.
   */
  private readonly allowedIps: string[];

  constructor(
    @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQ: Queue,
    @InjectQueue(OUTBOUND_SEND_QUEUE) private readonly outboundQ: Queue,
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    const raw = this.configService.get<string>('BULL_BOARD_ALLOWED_IPS', '127.0.0.1,::1');
    this.allowedIps = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /**
   * F-6: check IP có trong allowlist không. Hỗ trợ exact match (127.0.0.1) và
   * CIDR (10.0.0.0/8). Nếu allowlist rỗng → fail-safe deny.
   *
   * Lưu ý: `req.ip` phụ thuộc Express `trust proxy` setting. Nếu behind ALB
   * phải bật trust proxy trong main.ts thì req.ip mới là client IP thật.
   */
  private isIpAllowed(ip: string): boolean {
    if (!ip || this.allowedIps.length === 0) return false;
    for (const allowed of this.allowedIps) {
      if (allowed === ip) return true;
      // CIDR check — chỉ support IPv4 đơn giản (/8, /16, /24).
      if (allowed.includes('/')) {
        const [net, bits] = allowed.split('/');
        const mask = bits ? (0xffffffff << (32 - parseInt(bits, 10))) >>> 0 : 0xffffffff;
        const ipNum = this.ipv4ToInt(ip);
        const netNum = this.ipv4ToInt(net);
        if (ipNum !== null && netNum !== null && (ipNum & mask) === (netNum & mask)) {
          return true;
        }
      }
    }
    return false;
  }

  private ipv4ToInt(ip: string): number | null {
    const parts = ip.split('.');
    if (parts.length !== 4) return null;
    let result = 0;
    for (const p of parts) {
      const n = parseInt(p, 10);
      if (isNaN(n) || n < 0 || n > 255) return null;
      result = (result << 8) + n;
    }
    return result >>> 0;
  }

  /**
   * Public JWT/role gate middleware. Extracted từ onModuleInit để có thể test
   * độc lập mà không cần mock Bull Board / ExpressAdapter (cả 2 đều require
   * runtime instances).
   *
   * F-7: Response format `{ error: string }` (application/json) là intentional.
   * Lý do: trả JSON nhất quán với toàn bộ NestJS REST API (tránh HTML/text
   * mà tooling / curl script khó parse). Status code tách biệt:
   *   401 — không có token / token invalid / token expired.
   *   403 — IP không trong allowlist / role không đủ quyền.
   * Không leak role info khi token invalid (luôn 401 trước khi check role).
   */
  public authMiddleware = (req: any, res: any, next: any): void => {
    try {
      const clientIp = (req.ip || req.connection?.remoteAddress || '').toString();
      if (!this.isIpAllowed(clientIp)) {
        res.status(403).json({ error: 'IP không trong allowlist Bull Board.' });
        return;
      }
      const auth = (req.headers?.authorization || '').toString();
      const token = auth.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        res.status(401).json({ error: 'Bull Board yêu cầu Bearer token.' });
        return;
      }
      const payload = this.jwtService.verify(token);
      const role = (payload as any)?.role;
      const allowedRoles = ['orgadmin', 'superadmin', 'super_admin'];
      if (!allowedRoles.includes(role)) {
        res.status(403).json({ error: 'Bull Board chỉ dành cho orgadmin.' });
        return;
      }
      next();
    } catch {
      res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn.' });
    }
  };

  onModuleInit() {
    const adapter = new ExpressAdapter();
    // Same path as app.use mount bên dưới — bull-board router strip the prefix.
    adapter.setBasePath('/admin/queues');
    createBullBoard({
      queues: [new BullAdapter(this.webhookQ), new BullAdapter(this.outboundQ)],
      serverAdapter: adapter,
    });

    const httpAdapter = this.httpAdapterHost.httpAdapter;
    httpAdapter.use('/admin/queues', this.authMiddleware, adapter.getRouter());

    // eslint-disable-next-line no-console
    console.log('[Bull Board] mounted at /admin/queues (JWT + orgadmin gate)');
  }
}

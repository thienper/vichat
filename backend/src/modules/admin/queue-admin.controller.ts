import { Injectable, Controller, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { InjectQueue } from '@nestjs/bull';
import { JwtService } from '@nestjs/jwt';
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
 * Production:
 * - Mount chỉ ở internal/ops environment hoặc behind VPN.
 * - Payload Bull Board có thể lộ content message + recipient IDs — cân nhắc
 *   redaction nếu expose bên ngoài.
 */
@Controller('admin/queues')
export class QueueAdminController implements OnModuleInit {
  constructor(
    @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQ: Queue,
    @InjectQueue(OUTBOUND_SEND_QUEUE) private readonly outboundQ: Queue,
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Public JWT/role gate middleware. Extracted từ onModuleInit để có thể test
   * độc lập mà không cần mock Bull Board / ExpressAdapter (cả 2 đều require
   * runtime instances).
   */
  public authMiddleware = (req: any, res: any, next: any): void => {
    try {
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

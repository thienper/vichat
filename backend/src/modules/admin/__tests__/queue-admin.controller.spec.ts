import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { QueueAdminController } from '../queue-admin.controller';
import {
  WEBHOOK_INGEST_QUEUE,
  OUTBOUND_SEND_QUEUE,
} from '../../../infra/queue/queue.constants';

/**
 * Unit tests cho QueueAdminController (Phase 2B).
 *
 * Cover:
 * - constructor inject 2 queues + JwtService + HttpAdapterHost + ConfigService.
 * - authMiddleware (public method để test không cần mock Bull Board runtime):
 *   • F-6: IP allowlist — 403 nếu IP không trong allowlist.
 *   • 401 nếu không có token / token invalid.
 *   • 403 nếu role không thuộc admin.
 *   • next() nếu role='orgadmin' | 'superadmin' | 'super_admin'.
 *   • Bearer prefix case-insensitive.
 */
describe('QueueAdminController', () => {
  let controller: QueueAdminController;
  let mockWebhookQ: any;
  let mockOutboundQ: any;
  let mockJwt: any;
  let mockConfig: any;

  beforeEach(async () => {
    mockWebhookQ = { name: 'webhook-ingest' };
    mockOutboundQ = { name: 'outbound-send' };
    mockJwt = { verify: jest.fn() };
    // F-6: default allowlist = '127.0.0.1,::1' (dev convenience). Test IP allowlist
    // bằng cách tạo instance riêng với config override.
    mockConfig = { get: jest.fn().mockReturnValue('127.0.0.1,::1') };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [QueueAdminController],
      providers: [
        { provide: getQueueToken(WEBHOOK_INGEST_QUEUE), useValue: mockWebhookQ },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: mockOutboundQ },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
        {
          provide: HttpAdapterHost,
          useValue: { httpAdapter: { use: jest.fn() } },
        },
      ],
    }).compile();

    controller = module.get<QueueAdminController>(QueueAdminController);
  });

  /** Helper tạo instance với allowlist tùy chỉnh (cho test IP allowlist F-6). */
  async function buildWithAllowlist(allowedIps: string): Promise<QueueAdminController> {
    mockConfig.get.mockReturnValueOnce(allowedIps);
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QueueAdminController],
      providers: [
        { provide: getQueueToken(WEBHOOK_INGEST_QUEUE), useValue: mockWebhookQ },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: mockOutboundQ },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
        {
          provide: HttpAdapterHost,
          useValue: { httpAdapter: { use: jest.fn() } },
        },
      ],
    }).compile();
    return module.get<QueueAdminController>(QueueAdminController);
  }

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ── F-6: IP allowlist ──────────────────────────────────────
  describe('F-6: IP allowlist', () => {
    it('403 khi IP không trong allowlist', async () => {
      const ctrl = await buildWithAllowlist('10.0.0.0/8');
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();
      ctrl.authMiddleware(
        { ip: '192.168.1.5', headers: { authorization: 'Bearer t' } },
        res,
        next,
      );
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
      expect(mockJwt.verify).not.toHaveBeenCalled();
    });

    it('next() khi IP exact match trong allowlist', async () => {
      const ctrl = await buildWithAllowlist('10.0.0.5,127.0.0.1');
      mockJwt.verify.mockReturnValue({ role: 'orgadmin' });
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();
      ctrl.authMiddleware(
        { ip: '10.0.0.5', headers: { authorization: 'Bearer t' } },
        res,
        next,
      );
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('next() khi IP match CIDR /24', async () => {
      const ctrl = await buildWithAllowlist('10.0.0.0/24');
      mockJwt.verify.mockReturnValue({ role: 'orgadmin' });
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();
      ctrl.authMiddleware(
        { ip: '10.0.0.42', headers: { authorization: 'Bearer t' } },
        res,
        next,
      );
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('403 khi IP ngoài CIDR /24', async () => {
      const ctrl = await buildWithAllowlist('10.0.0.0/24');
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();
      ctrl.authMiddleware(
        { ip: '10.0.1.42', headers: { authorization: 'Bearer t' } },
        res,
        next,
      );
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('default dev allowlist (127.0.0.1) cho phép localhost', async () => {
      // beforeEach đã dùng default '127.0.0.1,::1'.
      mockJwt.verify.mockReturnValue({ role: 'orgadmin' });
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();
      controller.authMiddleware(
        { ip: '127.0.0.1', headers: { authorization: 'Bearer t' } },
        res,
        next,
      );
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  // ── Original: JWT + role gate (cần IP allowlist pass trước) ──────
  it('authMiddleware: 401 nếu không có token (default IP allowlist pass)', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware({ ip: '127.0.0.1', headers: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
    expect(mockJwt.verify).not.toHaveBeenCalled();
  });

  it('authMiddleware: 401 nếu jwt.verify throws', () => {
    mockJwt.verify.mockImplementation(() => {
      throw new Error('invalid');
    });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer bad-token' } },
      res,
      next,
    );

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('authMiddleware: 403 nếu role không phải orgadmin/superadmin/super_admin', () => {
    mockJwt.verify.mockReturnValue({ role: 'staff' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer valid-token' } },
      res,
      next,
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('authMiddleware: next() nếu role="orgadmin"', () => {
    mockJwt.verify.mockReturnValue({ role: 'orgadmin', sub: 'u-1' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer valid-token' } },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('authMiddleware: next() nếu role="superadmin"', () => {
    mockJwt.verify.mockReturnValue({ role: 'superadmin' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer t' } },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('authMiddleware: next() nếu role="super_admin" (legacy alias)', () => {
    mockJwt.verify.mockReturnValue({ role: 'super_admin' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer t' } },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('authMiddleware: case-insensitive Bearer prefix', () => {
    mockJwt.verify.mockReturnValue({ role: 'orgadmin' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'bearer xyz' } },
      res,
      next,
    );

    expect(mockJwt.verify).toHaveBeenCalledWith('xyz');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('authMiddleware: 401 (KHÔNG 403) khi token expired (JWT verify throws trước)', () => {
    mockJwt.verify.mockImplementation(() => {
      const err = new Error('jwt expired');
      (err as any).name = 'TokenExpiredError';
      throw err;
    });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { ip: '127.0.0.1', headers: { authorization: 'Bearer expired' } },
      res,
      next,
    );

    // Token expired → 401 (auth fail), không leak role info.
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

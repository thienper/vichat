import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { JwtService } from '@nestjs/jwt';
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
 * - constructor inject 2 queues + JwtService + HttpAdapterHost.
 * - authMiddleware (public method để test không cần mock Bull Board runtime):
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

  beforeEach(async () => {
    mockWebhookQ = { name: 'webhook-ingest' };
    mockOutboundQ = { name: 'outbound-send' };
    mockJwt = { verify: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [QueueAdminController],
      providers: [
        { provide: getQueueToken(WEBHOOK_INGEST_QUEUE), useValue: mockWebhookQ },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: mockOutboundQ },
        { provide: JwtService, useValue: mockJwt },
        {
          provide: HttpAdapterHost,
          useValue: { httpAdapter: { use: jest.fn() } },
        },
      ],
    }).compile();

    controller = module.get<QueueAdminController>(QueueAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('authMiddleware: 401 nếu không có token', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware({ headers: {} }, res, next);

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
      { headers: { authorization: 'Bearer bad-token' } },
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
      { headers: { authorization: 'Bearer valid-token' } },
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
      { headers: { authorization: 'Bearer valid-token' } },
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
    controller.authMiddleware({ headers: { authorization: 'Bearer t' } }, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('authMiddleware: next() nếu role="super_admin" (legacy alias)', () => {
    mockJwt.verify.mockReturnValue({ role: 'super_admin' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware({ headers: { authorization: 'Bearer t' } }, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('authMiddleware: case-insensitive Bearer prefix', () => {
    mockJwt.verify.mockReturnValue({ role: 'orgadmin' });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    controller.authMiddleware(
      { headers: { authorization: 'bearer xyz' } },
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
      { headers: { authorization: 'Bearer expired' } },
      res,
      next,
    );

    // Token expired → 401 (auth fail), không leak role info.
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

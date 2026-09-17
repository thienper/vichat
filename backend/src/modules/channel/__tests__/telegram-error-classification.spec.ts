import { Test, TestingModule } from '@nestjs/testing';
import { TelegramBridgeService } from '../telegram-bridge/telegram-bridge.service';
import { TelegramListenerService } from '../telegram-bridge/telegram-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ConfigService } from '@nestjs/config';
import { RateLimitError, NonRetryableError } from '../../../infra/queue/rate-limit.error';

/**
 * Unit tests cho TelegramBridgeService error classification (Phase 2 A7).
 *
 * Cover:
 * - classifyTelegramError() trả về RateLimitError cho FLOOD_WAIT_XXX (lấy seconds
 *   từ err.seconds hoặc regex parse).
 * - Trả về NonRetryableError cho PEER_FLOOD/USER_DEACTIVATED/USER_IS_BLOCKED/
 *   PEER_ID_INVALID (400), AUTH_KEY_INVALID/SESSION_REVOKED (401), media errors (400).
 * - Trả về null cho unknown error → giữ fallback behavior.
 */
describe('TelegramBridgeService — Phase 2 error classification', () => {
  let service: TelegramBridgeService;
  let mockPrisma: any;
  let mockListener: any;

  beforeEach(async () => {
    mockPrisma = { channel: { update: jest.fn().mockResolvedValue({}) } };
    mockListener = { getActiveClient: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelegramBridgeService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: R2Service, useValue: {} },
        { provide: MediaSignService, useValue: {} },
        { provide: ConfigService, useValue: { get: () => 'test' } },
        { provide: TelegramListenerService, useValue: mockListener },
      ],
    }).compile();
    service = module.get<TelegramBridgeService>(TelegramBridgeService);
  });

  // ── classifyTelegramError (direct) ──────────────────────────────
  describe('classifyTelegramError (private)', () => {
    it('FLOOD_WAIT_30 + err.seconds=30 → RateLimitError(30s)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'FLOOD_WAIT_30', seconds: 30 });
      expect(cls).toBeInstanceOf(RateLimitError);
      expect(cls.retryAfterSeconds).toBe(30);
    });

    it('FLOOD_WAIT (no seconds) → parse từ regex "FLOOD_WAIT_45" → 45s', () => {
      const cls = (service as any).classifyTelegramError({ message: 'FLOOD_WAIT_45 some context' });
      expect(cls).toBeInstanceOf(RateLimitError);
      expect(cls.retryAfterSeconds).toBe(45);
    });

    it('FLOOD_WAIT không có số → default 60s', () => {
      const cls = (service as any).classifyTelegramError({ message: 'FLOOD_WAIT' });
      expect(cls).toBeInstanceOf(RateLimitError);
      expect(cls.retryAfterSeconds).toBe(60);
    });

    it('PEER_FLOOD → NonRetryableError(400)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'PEER_FLOOD' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('USER_DEACTIVATED → NonRetryableError(400)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'USER_DEACTIVATED' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('USER_IS_BLOCKED → NonRetryableError(400)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'USER_IS_BLOCKED' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('PEER_ID_INVALID → NonRetryableError(400)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'PEER_ID_INVALID' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('AUTH_KEY_INVALID → NonRetryableError(401)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'AUTH_KEY_INVALID' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(401);
    });

    it('SESSION_REVOKED → NonRetryableError(401)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'SESSION_REVOKED' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(401);
    });

    it('PHOTO_INVALID → NonRetryableError(400) — media format', () => {
      const cls = (service as any).classifyTelegramError({ message: 'PHOTO_INVALID' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('FILE_REFERENCE_* → NonRetryableError(400)', () => {
      const cls = (service as any).classifyTelegramError({ message: 'FILE_REFERENCE_EXPIRED' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('unknown error → null', () => {
      const cls = (service as any).classifyTelegramError({ message: 'random telegram error xyz' });
      expect(cls).toBeNull();
    });

    it('null/undefined input → null', () => {
      expect((service as any).classifyTelegramError(null)).toBeNull();
      expect((service as any).classifyTelegramError(undefined)).toBeNull();
    });
  });
});

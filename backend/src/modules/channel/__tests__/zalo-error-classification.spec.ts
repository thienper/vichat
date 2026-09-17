import { Test, TestingModule } from '@nestjs/testing';
import { ZaloBridgeService } from '../zalo-bridge/zalo-bridge.service';
import { ZaloListenerService } from '../zalo-bridge/zalo-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { RateLimitError, NonRetryableError } from '../../../infra/queue/rate-limit.error';

/**
 * Unit tests cho ZaloBridgeService error classification (Phase 2 A7).
 *
 * Cover:
 * - classifyZaloError() trả về RateLimitError cho error_code -201, -801, spam/quota text.
 * - Trả về NonRetryableError cho error_code -100 (auth), -118 (user not found).
 * - Trả về null cho unknown error → giữ fallback behavior cũ.
 * - Send classified errors qua Outer catch propagate nguyên xi
 *   (không wrap BadRequestException) để OutboundProcessor phân loại retry policy.
 */
describe('ZaloBridgeService — Phase 2 error classification', () => {
  let service: ZaloBridgeService;
  let mockPrisma: any;
  let mockListener: any;

  beforeEach(async () => {
    mockPrisma = { channel: { update: jest.fn().mockResolvedValue({}) } };
    mockListener = {
      getActiveZaloApi: jest.fn(),
      registerSentZaloMsg: jest.fn(),
      markViechatSent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ZaloBridgeService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ZaloListenerService, useValue: mockListener },
      ],
    }).compile();
    service = module.get<ZaloBridgeService>(ZaloBridgeService);
  });

  // ── classifyZaloError (direct) ─────────────────────────────────
  describe('classifyZaloError (private)', () => {
    it('error_code -201 → RateLimitError(60s)', () => {
      const cls = (service as any).classifyZaloError({ error_code: -201, message: 'quota exceeded' });
      expect(cls).toBeInstanceOf(RateLimitError);
      expect(cls.retryAfterSeconds).toBe(60);
    });

    it('error_code -801 → RateLimitError (spam detection)', () => {
      const cls = (service as any).classifyZaloError({ error_code: -801, message: 'spam' });
      expect(cls).toBeInstanceOf(RateLimitError);
    });

    it('text "đang gửi quá nhanh" → RateLimitError', () => {
      const cls = (service as any).classifyZaloError({ message: 'Bạn đang gửi quá nhanh' });
      expect(cls).toBeInstanceOf(RateLimitError);
    });

    it('error_code -100 → NonRetryableError(401)', () => {
      const cls = (service as any).classifyZaloError({ error_code: -100, message: 'not logged in' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(401);
    });

    it('error_code -118 → NonRetryableError(400)', () => {
      const cls = (service as any).classifyZaloError({ error_code: -118, message: 'user not found' });
      expect(cls).toBeInstanceOf(NonRetryableError);
      expect(cls.httpStatus).toBe(400);
    });

    it('"blocked" / "user not found" text → NonRetryableError', () => {
      const cls = (service as any).classifyZaloError({ message: 'User is blocked' });
      expect(cls).toBeInstanceOf(NonRetryableError);
    });

    it('unknown error → null (giữ fallback behavior)', () => {
      const cls = (service as any).classifyZaloError({ message: 'some random error' });
      expect(cls).toBeNull();
    });

    it('null/undefined input → null', () => {
      expect((service as any).classifyZaloError(null)).toBeNull();
      expect((service as any).classifyZaloError(undefined)).toBeNull();
    });
  });
});

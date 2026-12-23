import { Logger } from '@nestjs/common';
import { InboxService } from '../inbox.service';

/**
 * Khách nhắn khi hội thoại còn trong cooldown AI: tin phải được HOÃN rồi xử lý lại
 * khi hết cooldown, không được bị bỏ im lặng.
 */
describe('InboxService - AI cooldown deferral', () => {
  let service: any;
  const channel = { id: 'ch-1', platform: 'zalo', aiEnabled: true };
  const conversation = { id: 'conv-1', customerId: null, aiEnabled: true };

  const prisma = {
    aiConfig: {
      findUnique: jest.fn().mockResolvedValue({
        masterEnabled: true,
        autoReplyLevel: 'L2',
        aiCooldownSeconds: 30,
        aiMaxPerHourPerChannel: 30,
        aiMaxPerDayPerTenant: 200,
      }),
    },
  };
  const aiRateLimiter = { canReplyAsync: jest.fn(), canReply: jest.fn() };
  const aiEngine = { generateReply: jest.fn().mockResolvedValue(null) };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    service = Object.create(InboxService.prototype);
    service.logger = new Logger('test');
    jest.spyOn(service.logger, 'warn').mockImplementation(() => undefined);
    jest.spyOn(service.logger, 'log').mockImplementation(() => undefined);
    service.prisma = prisma;
    service.aiRateLimiter = aiRateLimiter;
    service.aiEngineService = aiEngine;
    service.aiDebounceTimers = new Map();
    service.aiDebounceBuffers = new Map();
    service.aiDebounceFirstArrival = new Map();
    service.aiDebounceConfigCache = new Map();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('hoãn tin và xử lý lại sau khi hết cooldown thay vì bỏ rơi khách', async () => {
    aiRateLimiter.canReplyAsync
      .mockResolvedValueOnce({ allowed: false, kind: 'cooldown', retryAfterSeconds: 12 })
      .mockResolvedValueOnce({ allowed: true });

    await service.triggerAiAssistant('t-1', channel, conversation, 'Văn phòng nha');

    expect(aiEngine.generateReply).not.toHaveBeenCalled();
    expect(service.aiDebounceBuffers.get('conv-1')).toEqual(['Văn phòng nha']);
    expect(service.aiDebounceTimers.has('conv-1')).toBe(true);

    // Chưa hết cooldown → chưa gọi lại
    await jest.advanceTimersByTimeAsync(11_000);
    expect(aiRateLimiter.canReplyAsync).toHaveBeenCalledTimes(1);

    // Hết cooldown (12s + 0.5s) → xử lý lại và gọi AI
    await jest.advanceTimersByTimeAsync(2_000);
    expect(aiRateLimiter.canReplyAsync).toHaveBeenCalledTimes(2);
    expect(aiEngine.generateReply).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 'conv-1', incomingMessage: 'Văn phòng nha' }),
    );
  });

  it('không hoãn khi bị chặn bởi hạn mức cứng (giờ/ngày)', async () => {
    aiRateLimiter.canReplyAsync.mockResolvedValue({
      allowed: false,
      kind: 'tenant_daily',
      retryAfterSeconds: 3600,
    });

    await service.triggerAiAssistant('t-1', channel, conversation, 'Alo');

    expect(service.aiDebounceBuffers.has('conv-1')).toBe(false);
    expect(service.aiDebounceTimers.has('conv-1')).toBe(false);
    expect(aiEngine.generateReply).not.toHaveBeenCalled();
  });

  it('tin bị hoãn được ghép trước tin mới đến trong lúc chờ', () => {
    service.aiDebounceBuffers.set('conv-1', ['tin mới']);
    service.aiDebounceTimers.set('conv-1', setTimeout(() => undefined, 5000));

    service.deferAiUntilCooldownEnds('t-1', channel, conversation, 'tin cũ', 20);

    expect(service.aiDebounceBuffers.get('conv-1')).toEqual(['tin cũ', 'tin mới']);
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { OutboundProcessor } from '../outbound.processor';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxGateway } from '../inbox.gateway';
import { BridgeRegistry } from '../../channel/contracts/bridge-registry.service';
import { RateLimitError, NonRetryableError } from '../../../infra/queue/rate-limit.error';
import { RateLimitService } from '../../rate-limit/rate-limit.service';

/**
 * Unit tests cho OutboundProcessor.
 *
 * Cover các path quan trọng:
 * - Happy path: bridge trả success → mark sent + emit WS.
 * - remoteId save.
 * - Idempotency: message đã sent → skip.
 * - Message/channel không tồn tại → skip (không retry).
 * - RateLimitError → rethrow (BullMQ retry với backoff).
 * - NonRetryableError → mark failed + rethrow (vào DLQ).
 * - success=false → throw generic → BullMQ retry.
 * - No bridge for platform → NonRetryableError.
 * - onFailed: max attempts → mark failed (DLQ path).
 * - onFailed: DB lỗi khi mark → catch + log (không throw ra worker).
 */
describe('OutboundProcessor', () => {
  let processor: OutboundProcessor;
  let mockPrisma: any;
  let mockGateway: any;
  let mockRegistry: any;
  let mockBridge: any;
  let mockRateLimit: any;

  const baseJob = {
    id: 'job-1',
    data: {
      messageId: 'msg-1',
      channelId: 'ch-1',
      bridgeRecipientId: 'user_123',
      tenantId: 't-1',
      payload: { content: 'hello', mediaUrl: undefined },
    },
    // onFailed dispatch theo job.name — baseJob mặc định là SEND_MESSAGE.
    name: 'send-message',
    attemptsMade: 0,
  } as any;

  const fakeMessage = {
    id: 'msg-1',
    tenantId: 't-1',
    conversationId: 'conv-1',
    status: 'pending',
    error: null,
    remoteId: null,
  };

  const fakeChannel = {
    id: 'ch-1',
    tenantId: 't-1',
    platform: 'fb_official',
    encryptedToken: 'fake-token',
  };

  beforeEach(async () => {
    mockPrisma = {
      message: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({ ...fakeMessage, status: 'sent' }),
      },
      channel: {
        findFirst: jest.fn(),
      },
    };
    mockGateway = {
      emitMessageStatus: jest.fn(),
      emitScheduledMessageSent: jest.fn(),
    };
    mockBridge = {
      sendMessage: jest.fn(),
    };
    mockRegistry = {
      tryGet: jest.fn().mockReturnValue(mockBridge),
    };
    mockRateLimit = {
      checkCanSend: jest.fn().mockResolvedValue({ allowed: true }),
      recordSent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OutboundProcessor,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: InboxGateway, useValue: mockGateway },
        { provide: BridgeRegistry, useValue: mockRegistry },
        { provide: RateLimitService, useValue: mockRateLimit },
      ],
    }).compile();

    processor = module.get<OutboundProcessor>(OutboundProcessor);
    jest.clearAllMocks();

    // Default: message + channel tồn tại, status='pending'.
    mockPrisma.message.findUnique.mockResolvedValue({ ...fakeMessage });
    mockPrisma.channel.findFirst.mockResolvedValue({ ...fakeChannel });
  });

  // ── Happy path ───────────────────────────────────────────────
  describe('handleSendMessage — happy path', () => {
    it('marks message sent + emits WS status khi bridge trả success=true', async () => {
      mockBridge.sendMessage.mockResolvedValue({ success: true });

      await processor.handleSendMessage(baseJob);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: { status: 'sent', error: null }, // không có remoteId key khi undefined
      });
      expect(mockGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
        messageId: 'msg-1',
        conversationId: 'conv-1',
        status: 'sent',
      });
    });

    it('saves remoteId từ bridge response', async () => {
      mockBridge.sendMessage.mockResolvedValue({
        success: true,
        remoteId: 'm_abc123',
      });

      await processor.handleSendMessage(baseJob);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: {
          status: 'sent',
          error: null,
          remoteId: 'm_abc123',
        },
      });
    });

    it('coerces numeric remoteId từ bridge (như Zalo integer msgId) thành String cho Prisma', async () => {
      mockBridge.sendMessage.mockResolvedValue({
        success: true,
        remoteId: 8325737015974 as any,
      });

      await processor.handleSendMessage(baseJob);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: {
          status: 'sent',
          error: null,
          remoteId: '8325737015974',
        },
      });
    });

    it('resolves replyToRemoteId from replied message and passes to bridge', async () => {
      mockPrisma.message.findUnique
        .mockResolvedValueOnce({
          ...fakeMessage,
          replyToId: 'replied-msg-1',
        })
        .mockResolvedValueOnce({
          id: 'replied-msg-1',
          remoteId: 'remote-reply-target',
          content: 'Nội dung tin gốc',
          createdAt: new Date(1700000000000),
          senderName: 'Khách hàng',
        });

      mockBridge.sendMessage.mockResolvedValue({
        success: true,
        remoteId: 'new-remote-id',
      });

      await processor.handleSendMessage(baseJob);

      expect(mockBridge.sendMessage).toHaveBeenCalledWith(
        fakeChannel,
        'user_123',
        expect.objectContaining({
          content: 'hello',
          replyToRemoteId: 'remote-reply-target',
          replyToMessage: expect.objectContaining({
            content: 'Nội dung tin gốc',
            ts: 1700000000000,
          }),
        }),
      );
    });
  });

  // ── Idempotency + skip cases ──────────────────────────────────
  describe('handleSendMessage — skip cases', () => {
    it('skip khi message đã sent (idempotency check)', async () => {
      mockPrisma.message.findUnique.mockResolvedValue({
        ...fakeMessage,
        status: 'sent',
      });

      await processor.handleSendMessage(baseJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
      expect(mockGateway.emitMessageStatus).not.toHaveBeenCalled();
    });

    it('skip khi message không tồn tại', async () => {
      mockPrisma.message.findUnique.mockResolvedValue(null);

      await processor.handleSendMessage(baseJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('skip khi channel không tồn tại', async () => {
      mockPrisma.channel.findFirst.mockResolvedValue(null);

      await processor.handleSendMessage(baseJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('throw NonRetryableError khi platform không có bridge', async () => {
      mockRegistry.tryGet.mockReturnValue(null);

      await expect(processor.handleSendMessage(baseJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });
  });

  // ── Error classification ──────────────────────────────────────
  describe('handleSendMessage — error paths', () => {
    it('RateLimitError: move job to delayed queue với delay = retryAfterSeconds * 1000', async () => {
      const moveToDelayedMock = jest.fn().mockResolvedValue(undefined);
      const job = { ...baseJob, attemptsMade: 0, moveToDelayed: moveToDelayedMock, token: 'tok-1' };
      const now = Date.now();
      mockBridge.sendMessage.mockRejectedValue(new RateLimitError('429 rate limit', 30));

      await processor.handleSendMessage(job);

      // moveToDelayed called với delay = 30s = 30000ms (timestamp ≈ now + 30000).
      expect(moveToDelayedMock).toHaveBeenCalledTimes(1);
      const [targetTs] = moveToDelayedMock.mock.calls[0];
      expect(targetTs).toBeGreaterThanOrEqual(now + 29000);
      expect(targetTs).toBeLessThanOrEqual(now + 60000);

      // KHÔNG rethrow, KHÔNG markFailed — job đã được move sang delayed queue.
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
      expect(mockGateway.emitMessageStatus).not.toHaveBeenCalled();
    });

    it('RateLimitError: default delay = 60s khi retryAfterSeconds undefined', async () => {
      const moveToDelayedMock = jest.fn().mockResolvedValue(undefined);
      const job = { ...baseJob, moveToDelayed: moveToDelayedMock };
      // Construct RateLimitError without retryAfterSeconds → defaults to 60.
      mockBridge.sendMessage.mockRejectedValue(new RateLimitError('generic 429'));

      await processor.handleSendMessage(job);

      expect(moveToDelayedMock).toHaveBeenCalledTimes(1);
      const [targetTs] = moveToDelayedMock.mock.calls[0];
      const delay = targetTs - Date.now();
      expect(delay).toBeGreaterThanOrEqual(59000);
      expect(delay).toBeLessThanOrEqual(70000); // 1s tolerance for execution
    });

    it('RateLimitError: fallback to throw err khi moveToDelayed throw (degraded path)', async () => {
      const moveToDelayedMock = jest.fn().mockRejectedValue(new Error('Redis down'));
      const job = { ...baseJob, moveToDelayed: moveToDelayedMock };
      const rateLimitErr = new RateLimitError('429 rate limit', 60);
      mockBridge.sendMessage.mockRejectedValue(rateLimitErr);

      // Fallback path: throw rateLimitErr để BullMQ dùng default backoff (degraded).
      await expect(processor.handleSendMessage(job)).rejects.toBe(rateLimitErr);
    });

    it('mark failed + throw NonRetryableError (401/403/400)', async () => {
      mockBridge.sendMessage.mockRejectedValue(new NonRetryableError('401 unauthorized', 401));

      await expect(processor.handleSendMessage(baseJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: { status: 'failed', error: expect.stringContaining('401 unauthorized') },
      });
    });

    it('rethrow generic Error → BullMQ retry', async () => {
      mockBridge.sendMessage.mockRejectedValue(new Error('Network timeout'));

      await expect(processor.handleSendMessage(baseJob)).rejects.toThrow('Network timeout');
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('throw Error khi bridge trả success=false (retry tiếp)', async () => {
      mockBridge.sendMessage.mockResolvedValue({ success: false });

      await expect(processor.handleSendMessage(baseJob)).rejects.toThrow(
        /Bridge trả về success=false/,
      );
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });
  });

  // ── DLQ handler ──────────────────────────────────────────────
  describe('onFailed — DLQ path', () => {
    it('mark failed sau khi attempts đạt max (5)', async () => {
      const job = { ...baseJob, attemptsMade: 5 } as any;
      const err = new Error('Final failure');

      await processor.onFailed(job, err);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: {
          status: 'failed',
          error: expect.stringMatching(/Đã retry 5 lần thất bại.*Final failure/),
        },
      });
      expect(mockGateway.emitMessageStatus).toHaveBeenCalledWith(
        't-1',
        expect.objectContaining({ status: 'failed' }),
      );
    });

    it('không mark failed khi attempts < max (để BullMQ retry)', async () => {
      const job = { ...baseJob, attemptsMade: 2 } as any;
      const err = new Error('Transient failure');

      await processor.onFailed(job, err);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('catch error khi markFailed throw — không để exception thoát ra worker', async () => {
      mockPrisma.message.update.mockRejectedValue(new Error('DB down'));
      const job = { ...baseJob, attemptsMade: 5 } as any;
      const err = new Error('Final failure');

      // Không throw ra ngoài — DLQ path an toàn.
      await expect(processor.onFailed(job, err)).resolves.toBeUndefined();
    });

    it('slice error message xuống 500 chars', async () => {
      const longErr = 'x'.repeat(1000);
      const job = { ...baseJob, attemptsMade: 5 } as any;

      await processor.onFailed(job, new Error(longErr));

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-1' },
        data: {
          status: 'failed',
          // "Đã retry 5 lần thất bại: " (28 chars) + "x"*500 = 528 chars → slice về 500.
          error: expect.any(String),
        },
      });
      const actualError = mockPrisma.message.update.mock.calls[0][0].data.error;
      expect(actualError.length).toBeLessThanOrEqual(500);
    });
  });

  // ── handleSendBroadcast ────────────────────────────
  describe('handleSendBroadcast', () => {
    const broadcastJob = {
      id: 'job-bcast-1',
      data: {
        campaignId: 'camp-1',
        recipientId: 'rec-1',
        tenantId: 't-1',
        channelId: 'ch-1',
        conversationId: 'conv-1',
        content: 'hi',
        mediaUrl: undefined,
      },
      attemptsMade: 0,
    } as any;

    const fakeRecipient = {
      id: 'rec-1',
      campaignId: 'camp-1',
      customerId: 'cust-1',
      status: 'enqueued',
    };
    const fakeCampaign = {
      id: 'camp-1',
      tenantId: 't-1',
      status: 'running',
      channelId: 'ch-1',
    };

    beforeEach(() => {
      // Extend mockPrisma with broadcast models
      mockPrisma.broadcastRecipient = {
        findUnique: jest.fn().mockResolvedValue(fakeRecipient),
        update: jest.fn().mockResolvedValue({ ...fakeRecipient, status: 'sent' }),
      };
      mockPrisma.broadcastCampaign = {
        findUnique: jest.fn().mockResolvedValue(fakeCampaign),
        update: jest.fn().mockResolvedValue({ ...fakeCampaign }),
      };
    });

    it('happy path: load → antiBan ok → sendMessage → update DB + recordSent', async () => {
      mockBridge.sendMessage.mockResolvedValue({ success: true, remoteId: 'm_xyz' });
      // handleSendBroadcast chỉ load channel khi campaign resolved — fakeChannel có sẵn ở scope.
      mockPrisma.channel.findFirst.mockResolvedValue({ ...fakeChannel });

      await processor.handleSendBroadcast(broadcastJob);

      // Anti-ban check đầu tiên.
      expect(mockRateLimit.checkCanSend).toHaveBeenCalledWith('t-1', 'ch-1');

      // Bridge được gọi với (channel, conversationId, payload).
      expect(mockBridge.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'ch-1' }),
        'conv-1',
        { content: 'hi', mediaUrl: undefined },
      );

      // Recipient status='sent' + sentAt.
      expect(mockPrisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: { status: 'sent', sentAt: expect.any(Date) },
      });
      // Campaign sentCount increment.
      expect(mockPrisma.broadcastCampaign.update).toHaveBeenCalledWith({
        where: { id: 'camp-1' },
        data: { sentCount: { increment: 1 } },
      });
      // Anti-ban recordSent.
      expect(mockRateLimit.recordSent).toHaveBeenCalledWith('t-1', 'ch-1');
    });

    it('idempotent: skip nếu recipient status != "enqueued"', async () => {
      mockPrisma.broadcastRecipient.findUnique.mockResolvedValue({
        ...fakeRecipient,
        status: 'sent',
      });

      await processor.handleSendBroadcast(broadcastJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
      expect(mockPrisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });

    it('skip nếu recipient không tồn tại', async () => {
      mockPrisma.broadcastRecipient.findUnique.mockResolvedValue(null);

      await processor.handleSendBroadcast(broadcastJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
    });

    it('campaign cancelled → mark recipient skipped + return', async () => {
      mockPrisma.broadcastCampaign.findUnique.mockResolvedValue({
        ...fakeCampaign,
        status: 'cancelled',
      });

      await processor.handleSendBroadcast(broadcastJob);

      expect(mockPrisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: {
          status: 'skipped',
          errorMessage: expect.stringContaining('huỷ'),
        },
      });
      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
    });

    it('anti-ban denied → throw RateLimitError (60s) cho worker delay', async () => {
      mockRateLimit.checkCanSend.mockResolvedValueOnce({
        allowed: false,
        reason: 'Daily quota exceeded',
      });

      await expect(processor.handleSendBroadcast(broadcastJob)).rejects.toThrow(RateLimitError);
      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
    });

    it('Channel không tồn tại → mark recipient failed + throw NonRetryableError', async () => {
      mockPrisma.channel.findFirst.mockResolvedValue(null);

      await expect(processor.handleSendBroadcast(broadcastJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: { status: 'failed', errorMessage: expect.stringContaining('Channel') },
      });
    });

    it('Bridge throw RateLimitError → moveToDelayed (không tốn attempt slot)', async () => {
      const moveToDelayedMock = jest.fn().mockResolvedValue(undefined);
      const job = { ...broadcastJob, moveToDelayed: moveToDelayedMock, token: 'tok-1' };
      mockBridge.sendMessage.mockRejectedValue(new RateLimitError('429', 45));

      await processor.handleSendBroadcast(job);

      expect(moveToDelayedMock).toHaveBeenCalledTimes(1);
      const [targetTs] = moveToDelayedMock.mock.calls[0];
      expect(targetTs).toBeGreaterThanOrEqual(Date.now() + 44000);
      expect(targetTs).toBeLessThanOrEqual(Date.now() + 100000);
    });

    it('Bridge throw NonRetryableError → mark failed + throw để DLQ', async () => {
      mockBridge.sendMessage.mockRejectedValue(new NonRetryableError('401 unauthorized', 401));

      await expect(processor.handleSendBroadcast(broadcastJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: { status: 'failed', errorMessage: expect.stringContaining('401 unauthorized') },
      });
    });

    it('Bridge success=false → throw generic để BullMQ retry (KHÔNG mark failed sớm)', async () => {
      // success=false được throw như generic Error. Trước đây processor mark
      // status='failed' ngay trong catch → retry lần sau bị idempotency check skip
      // (recipient.status !== 'enqueued' → return). Fix: chỉ mark failed khi
      // NonRetryableError HOẶC @OnQueueFailed hook (attempts exhausted).
      mockBridge.sendMessage.mockResolvedValue({ success: false });

      await expect(processor.handleSendBroadcast(broadcastJob)).rejects.toThrow(/success=false/);
      // Generic path: KHÔNG update status='failed' — để BullMQ retry xử lý.
      const updateCalls = mockPrisma.broadcastRecipient.update.mock.calls;
      const failedCall = updateCalls.find((c) => c[0]?.data?.status === 'failed');
      expect(failedCall).toBeUndefined();
    });
  });

  // ── handleSendScheduled ────────────────────────────
  describe('handleSendScheduled', () => {
    const scheduledJob = {
      id: 'job-sched-1',
      data: {
        scheduledMessageId: 'sm-1',
        tenantId: 't-1',
        conversationId: 'conv-1',
        scheduledAtEpochMs: Date.now() - 60000, // 1 phút trước (đã đến hạn)
      },
      attemptsMade: 0,
    } as any;

    const fakeScheduled = {
      id: 'sm-1',
      tenantId: 't-1',
      conversationId: 'conv-1',
      channelId: 'ch-1',
      text: 'Hello 9am',
      mediaUrl: null,
      repeatType: 'ONCE',
      scheduledAt: new Date(Date.now() - 60000),
      status: 'PENDING',
    };
    const fakeConv = {
      id: 'conv-1',
      tenantId: 't-1',
      channelId: 'ch-1',
      isDeleted: false,
    };

    beforeEach(() => {
      mockPrisma.scheduledMessage = {
        findUnique: jest.fn().mockResolvedValue(fakeScheduled),
        update: jest.fn().mockResolvedValue({ ...fakeScheduled, status: 'SENT' }),
      };
      mockPrisma.conversation = {
        findUnique: jest.fn().mockResolvedValue(fakeConv),
      };
      mockPrisma.channel = {
        findFirst: jest.fn().mockResolvedValue({ ...fakeChannel }),
        findUnique: jest.fn(),
      };
    });

    it('happy path ONCE: sendMessage OK → status=SENT', async () => {
      mockBridge.sendMessage.mockResolvedValue({ success: true, remoteId: 'tg-msg-1' });

      await processor.handleSendScheduled(scheduledJob);

      expect(mockBridge.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'ch-1' }),
        'conv-1',
        { content: 'Hello 9am', mediaUrl: undefined },
      );
      expect(mockPrisma.scheduledMessage.update).toHaveBeenCalledWith({
        where: { id: 'sm-1' },
        data: { lastSentAt: expect.any(Date), status: 'SENT' },
      });
      expect(mockGateway.emitScheduledMessageSent).toHaveBeenCalledWith('t-1', {
        conversationId: 'conv-1',
        scheduledMessageId: 'sm-1',
      });
    });

    it('happy path DAILY: sendMessage OK → nextDate = +1 day', async () => {
      const dailyScheduled = { ...fakeScheduled, repeatType: 'DAILY' };
      mockPrisma.scheduledMessage.findUnique.mockResolvedValue(dailyScheduled);
      mockBridge.sendMessage.mockResolvedValue({ success: true });

      const before = Date.now();
      await processor.handleSendScheduled(scheduledJob);

      const updateCall = mockPrisma.scheduledMessage.update.mock.calls[0][0];
      const nextAt = updateCall.data.scheduledAt.getTime();
      expect(updateCall.data.status).toBe('PENDING'); // vẫn pending vì lặp lại
      expect(nextAt).toBeGreaterThan(before + 23 * 3600 * 1000); // ~+24h
      expect(nextAt).toBeLessThan(before + 25 * 3600 * 1000);
    });

    it('idempotent: skip nếu status != "PENDING"', async () => {
      mockPrisma.scheduledMessage.findUnique.mockResolvedValue({
        ...fakeScheduled,
        status: 'SENT',
      });

      await processor.handleSendScheduled(scheduledJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
      expect(mockPrisma.scheduledMessage.update).not.toHaveBeenCalled();
    });

    it('scheduledMessage không tồn tại → skip', async () => {
      mockPrisma.scheduledMessage.findUnique.mockResolvedValue(null);

      await processor.handleSendScheduled(scheduledJob);

      expect(mockBridge.sendMessage).not.toHaveBeenCalled();
    });

    it('conversation deleted → mark FAILED + throw NonRetryableError', async () => {
      mockPrisma.conversation.findUnique.mockResolvedValue({ ...fakeConv, isDeleted: true });

      await expect(processor.handleSendScheduled(scheduledJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.scheduledMessage.update).toHaveBeenCalledWith({
        where: { id: 'sm-1' },
        data: { status: 'FAILED', failureReason: expect.stringContaining('xóa') },
      });
    });

    it('conversation wrong tenant → mark FAILED + throw NonRetryableError', async () => {
      mockPrisma.conversation.findUnique.mockResolvedValue({ ...fakeConv, tenantId: 'other-tenant' });

      await expect(processor.handleSendScheduled(scheduledJob)).rejects.toThrow(NonRetryableError);
    });

    it('bridge RateLimitError → moveToDelayed', async () => {
      const moveToDelayedMock = jest.fn().mockResolvedValue(undefined);
      const job = { ...scheduledJob, moveToDelayed: moveToDelayedMock };
      mockBridge.sendMessage.mockRejectedValue(new RateLimitError('429', 60));

      await processor.handleSendScheduled(job);

      expect(moveToDelayedMock).toHaveBeenCalledTimes(1);
      const [targetTs] = moveToDelayedMock.mock.calls[0];
      expect(targetTs).toBeGreaterThanOrEqual(Date.now() + 59000);
      expect(targetTs).toBeLessThanOrEqual(Date.now() + 70000);
      expect(mockPrisma.scheduledMessage.update).not.toHaveBeenCalled(); // chưa mark, sẽ retry
    });

    it('bridge NonRetryableError → mark FAILED + throw để DLQ', async () => {
      mockBridge.sendMessage.mockRejectedValue(new NonRetryableError('401 unauthorized', 401));

      await expect(processor.handleSendScheduled(scheduledJob)).rejects.toThrow(NonRetryableError);
      expect(mockPrisma.scheduledMessage.update).toHaveBeenCalledWith({
        where: { id: 'sm-1' },
        data: { status: 'FAILED', failureReason: expect.stringContaining('401 unauthorized') },
      });
    });
  });
});

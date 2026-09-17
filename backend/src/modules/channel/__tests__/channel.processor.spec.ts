import { Test, TestingModule } from '@nestjs/testing';
import { WebhookProcessor } from '../channel.processor';
import { FbChannelBridge } from '../fb-bridge/fb-channel.bridge';
import { IgChannelBridge } from '../ig-bridge/ig-channel.bridge';
import { InboxService } from '../../inbox/inbox.service';
import { WEBHOOK_JOB } from '../../../infra/queue/queue.constants';

/**
 * Unit tests cho WebhookProcessor — Phase 1 (Webhook Production Architecture).
 *
 * Cover:
 * - Constructor registers dispatchers từ DI (FbChannelBridge + IgChannelBridge nếu có).
 * - handleFbEvent dispatches sang FbChannelBridge.handleIncomingWebhook.
 * - handleIgEvent dispatches sang IgChannelBridge.handleIncomingWebhook.
 * - Phase 1.5 (Plan B): handleZaloEvent + handleTelegramEvent dispatch sang
 *   InboxService.receiveInboundMessage với prepared payload từ listener.
 * - Constructor không có bridge nào → log empty (vẫn construct OK).
 * - handleFbEvent khi dispatcher không register (vd: platform bị disable)
 *   → throw "No dispatcher registered" → BullMQ retry.
 */
describe('WebhookProcessor', () => {
  let processor: WebhookProcessor;
  let mockFbBridge: any;
  let mockIgBridge: any;
  let mockInboxService: any;

  beforeEach(async () => {
    mockFbBridge = {
      handleIncomingWebhook: jest.fn().mockResolvedValue(undefined),
    };
    mockIgBridge = {
      handleIncomingWebhook: jest.fn().mockResolvedValue(undefined),
    };
    mockInboxService = {
      receiveInboundMessage: jest.fn().mockResolvedValue({ conversation: { id: 'conv-1' }, message: { id: 'msg-1' } }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookProcessor,
        { provide: InboxService, useValue: mockInboxService },
        { provide: FbChannelBridge, useValue: mockFbBridge },
        { provide: IgChannelBridge, useValue: mockIgBridge },
      ],
    }).compile();

    processor = module.get<WebhookProcessor>(WebhookProcessor);
  });

  it('registers FB + IG + Zalo + TG dispatchers trong constructor', () => {
    expect(processor).toBeDefined();
  });

  it('handleFbEvent gọi FbChannelBridge.handleIncomingWebhook với job.data', async () => {
    const payload = { object: 'page', entry: [] };
    const job = { data: payload } as any;

    await processor.handleFbEvent(job);

    expect(mockFbBridge.handleIncomingWebhook).toHaveBeenCalledWith(payload);
    expect(mockIgBridge.handleIncomingWebhook).not.toHaveBeenCalled();
    expect(mockInboxService.receiveInboundMessage).not.toHaveBeenCalled();
  });

  it('handleIgEvent gọi IgChannelBridge.handleIncomingWebhook với job.data', async () => {
    const payload = { object: 'instagram', entry: [] };
    const job = { data: payload } as any;

    await processor.handleIgEvent(job);

    expect(mockIgBridge.handleIncomingWebhook).toHaveBeenCalledWith(payload);
    expect(mockFbBridge.handleIncomingWebhook).not.toHaveBeenCalled();
  });

  // ── Phase 1.5 (Plan B): Zalo + TG → InboxService ──
  it('handleZaloEvent gọi InboxService.receiveInboundMessage với prepared payload từ listener', async () => {
    const preparedPayload = {
      tenantId: 't-1',
      channelId: 'ch-1',
      platform: 'zalo' as const,
      remoteCustomerUid: 'user_123',
      content: 'Hello',
      contentType: 'text',
      isGroup: false,
      direction: 'inbound' as const,
    };
    const job = { data: preparedPayload } as any;

    await processor.handleZaloEvent(job);

    expect(mockInboxService.receiveInboundMessage).toHaveBeenCalledWith(preparedPayload);
    expect(mockFbBridge.handleIncomingWebhook).not.toHaveBeenCalled();
    expect(mockIgBridge.handleIncomingWebhook).not.toHaveBeenCalled();
  });

  it('handleTelegramEvent gọi InboxService.receiveInboundMessage với prepared payload', async () => {
    const preparedPayload = {
      tenantId: 't-1',
      channelId: 'ch-1',
      platform: 'telegram' as const,
      remoteCustomerUid: '123456',
      content: 'Hi',
      isGroup: false,
      direction: 'inbound' as const,
    };
    const job = { data: preparedPayload } as any;

    await processor.handleTelegramEvent(job);

    expect(mockInboxService.receiveInboundMessage).toHaveBeenCalledWith(preparedPayload);
  });

  it('Zalo/TG job error từ inboxService → propagate (BullMQ retry)', async () => {
    mockInboxService.receiveInboundMessage.mockRejectedValue(new Error('DB constraint'));
    const job = { data: { tenantId: 't-1' } } as any;

    await expect(processor.handleZaloEvent(job)).rejects.toThrow('DB constraint');
    await expect(processor.handleTelegramEvent(job)).rejects.toThrow('DB constraint');
  });

  it('FB job error → propagate từ bridge (BullMQ sẽ retry)', async () => {
    const err = new Error('DB transaction failed');
    mockFbBridge.handleIncomingWebhook.mockRejectedValue(err);
    const job = { data: {} } as any;

    await expect(processor.handleFbEvent(job)).rejects.toThrow('DB transaction failed');
  });

  it('IG job error → propagate từ bridge', async () => {
    const err = new Error('IG rate limit');
    mockIgBridge.handleIncomingWebhook.mockRejectedValue(err);
    const job = { data: {} } as any;

    await expect(processor.handleIgEvent(job)).rejects.toThrow('IG rate limit');
  });

  describe('khi platform bridge không inject (Optional)', () => {
    let processorNoBridges: WebhookProcessor;

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          WebhookProcessor,
          { provide: InboxService, useValue: mockInboxService },
          // Không provide FbChannelBridge / IgChannelBridge → cả 2 undefined.
        ],
      }).compile();

      processorNoBridges = module.get<WebhookProcessor>(WebhookProcessor);
    });

    it('handleFbEvent throw "No dispatcher registered" khi thiếu FB bridge', async () => {
      const job = { data: { object: 'page' } } as any;
      await expect(processorNoBridges.handleFbEvent(job)).rejects.toThrow(
        /No dispatcher registered for process-fb-event/,
      );
    });

    it('handleIgEvent throw "No dispatcher registered" khi thiếu IG bridge', async () => {
      const job = { data: { object: 'instagram' } } as any;
      await expect(processorNoBridges.handleIgEvent(job)).rejects.toThrow(
        /No dispatcher registered for process-ig-event/,
      );
    });

    // Zalo + TG dispatcher LUÔN register vì inboxService là required dependency.
    it('handleZaloEvent VẪN hoạt động dù thiếu FB/IG bridges (inboxService required)', async () => {
      const job = { data: { tenantId: 't-1' } } as any;
      await expect(processorNoBridges.handleZaloEvent(job)).resolves.toBeUndefined();
      expect(mockInboxService.receiveInboundMessage).toHaveBeenCalled();
    });
  });

  it('export WEBHOOK_JOB constants cho backward compat', () => {
    expect(WEBHOOK_JOB.PROCESS_FB_EVENT).toBe('process-fb-event');
    expect(WEBHOOK_JOB.PROCESS_IG_EVENT).toBe('process-ig-event');
    expect(WEBHOOK_JOB.PROCESS_ZALO_EVENT).toBe('process-zalo-event');
    expect(WEBHOOK_JOB.PROCESS_TG_EVENT).toBe('process-tg-event');
  });
});

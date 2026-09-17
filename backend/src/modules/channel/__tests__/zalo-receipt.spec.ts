import { Test, TestingModule } from '@nestjs/testing';
import { ZaloListenerService } from '../zalo-bridge/zalo-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ConfigService } from '@nestjs/config';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

/**
 * Unit tests cho Zalo receipt handlers (Phase 2).
 *
 * Cover:
 * - handleZaloDeliveredReceipts: map msgId → messageId, update DB + emit WS.
 * - handleZaloSeenReceipts: tương tự, set deliveredAt = readAt = now.
 * - Idempotency: skip nếu status đã là 'delivered' / 'read'.
 * - Skip nếu remoteId rỗng hoặc message không tồn tại trong DB.
 * - Error trong 1 receipt không break cả batch.
 */
describe('ZaloListenerService — Phase 2 receipts', () => {
  let service: ZaloListenerService;
  let mockPrisma: any;
  let mockInboxService: any;
  let mockInboxGateway: any;

  const channel = { id: 'ch-1', tenantId: 't-1', name: 'Zalo Test', uid: 'u-1' };

  beforeEach(async () => {
    mockPrisma = {
      message: {
        update: jest.fn().mockResolvedValue({ id: 'm-1', status: 'delivered' }),
      },
    };
    mockInboxService = {
      findOutboundMessageByRemoteId: jest.fn(),
    };
    mockInboxGateway = {
      emitMessageStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ZaloListenerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: R2Service, useValue: {} },
        { provide: MediaSignService, useValue: {} },
        { provide: ConfigService, useValue: { get: () => 'true' } },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<ZaloListenerService>(ZaloListenerService);
  });

  // ─── Delivered ───
  describe('handleZaloDeliveredReceipts', () => {
    it('update DB + emit WS cho tin outbound tìm thấy', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'sent',
      });

      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenCalledWith('t-1', 'zalo', 'zmid-1');
      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'm-1' },
        data: expect.objectContaining({
          status: 'delivered',
          deliveredAt: expect.any(Date),
        }),
      });
      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
        messageId: 'm-1',
        conversationId: 'conv-1',
        status: 'delivered',
      });
    });

    it('skip nếu remoteId rỗng', async () => {
      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: '' } },
        { data: {} },
        {},
      ]);

      expect(mockInboxService.findOutboundMessageByRemoteId).not.toHaveBeenCalled();
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('skip nếu message không tồn tại trong DB', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue(null);

      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: 'unknown' } },
      ]);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitMessageStatus).not.toHaveBeenCalled();
    });

    it('idempotent: skip nếu status đã là "delivered"', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });

      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitMessageStatus).not.toHaveBeenCalled();
    });

    it('idempotent: skip nếu status đã là "read" (không overwrite)', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'read',
      });

      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('error trong 1 receipt không break batch', async () => {
      mockInboxService.findOutboundMessageByRemoteId
        .mockRejectedValueOnce(new Error('DB blip'))
        .mockResolvedValueOnce({ id: 'm-2', conversationId: 'conv-2', status: 'sent' });

      await service.handleZaloDeliveredReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
        { data: { msgId: 'zmid-2' } },
      ]);

      // 2 lần find, 1 lần update + emit (cho zmid-2)
      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenCalledTimes(2);
      expect(mockPrisma.message.update).toHaveBeenCalledTimes(1);
      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledTimes(1);
    });

    it('messages không phải array → return sớm, không throw', async () => {
      await service.handleZaloDeliveredReceipts(channel, null as any);
      await service.handleZaloDeliveredReceipts(channel, undefined as any);
      await service.handleZaloDeliveredReceipts(channel, 'string' as any);

      expect(mockInboxService.findOutboundMessageByRemoteId).not.toHaveBeenCalled();
    });
  });

  // ─── Seen ───
  describe('handleZaloSeenReceipts', () => {
    it('update DB với status="read" + readAt + deliveredAt cùng now()', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'sent',
      });

      await service.handleZaloSeenReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'm-1' },
        data: expect.objectContaining({
          status: 'read',
          readAt: expect.any(Date),
          deliveredAt: expect.any(Date),
        }),
      });
      // readAt và deliveredAt phải cùng instant
      const call = mockPrisma.message.update.mock.calls[0][0];
      expect(call.data.readAt).toEqual(call.data.deliveredAt);

      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
        messageId: 'm-1',
        conversationId: 'conv-1',
        status: 'read',
      });
    });

    it('idempotent: skip nếu status đã là "read"', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'read',
      });

      await service.handleZaloSeenReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('KHÔNG skip nếu status="delivered" (vẫn promote lên read)', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });

      await service.handleZaloSeenReceipts(channel, [
        { data: { msgId: 'zmid-1' } },
      ]);

      expect(mockPrisma.message.update).toHaveBeenCalledWith({
        where: { id: 'm-1' },
        data: expect.objectContaining({ status: 'read' }),
      });
    });
  });
});

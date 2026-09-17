import { Test, TestingModule } from '@nestjs/testing';
import { FbBridgeService } from '../fb-bridge/fb-bridge.service';
import { IgBridgeService } from '../ig-bridge/ig-bridge.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { CommentAutoReplyService } from '../comment-auto-reply/comment-auto-reply.service';

/**
 * Unit tests cho FB/IG delivery receipt handlers (Phase 2).
 *
 * Cover:
 * - map mid → messageId, update DB + emit WS 'delivered'
 * - Idempotent: skip nếu status đã là 'delivered'/'read'
 * - Skip nếu remoteId rỗng hoặc message không tồn tại trong DB
 * - Error trong 1 receipt không break batch
 * - IG gọi platform 'instagram' (không phải 'facebook') khi query
 */
describe('FB/IG delivery receipt handlers — Phase 2', () => {
  let fbService: FbBridgeService;
  let igService: IgBridgeService;
  let mockPrisma: any;
  let mockInboxService: any;
  let mockInboxGateway: any;

  const channel = { id: 'ch-1', tenantId: 't-1', name: 'FB Page', uid: 'page-1' };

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
        FbBridgeService,
        IgBridgeService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
        { provide: CommentAutoReplyService, useValue: {} },
      ],
    }).compile();

    fbService = module.get<FbBridgeService>(FbBridgeService);
    igService = module.get<IgBridgeService>(IgBridgeService);
  });

  // ─── Facebook ───
  describe('FbBridgeService.handleFbDeliveryReceipts', () => {
    it('update DB + emit WS cho từng mid', async () => {
      mockInboxService.findOutboundMessageByRemoteId
        .mockResolvedValueOnce({ id: 'm-1', conversationId: 'conv-1', status: 'sent' })
        .mockResolvedValueOnce({ id: 'm-2', conversationId: 'conv-2', status: 'sent' });

      await fbService.handleFbDeliveryReceipts(channel, ['mid-A', 'mid-B']);

      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenCalledTimes(2);
      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenNthCalledWith(1, 't-1', 'facebook', 'mid-A');
      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenNthCalledWith(2, 't-1', 'facebook', 'mid-B');
      expect(mockPrisma.message.update).toHaveBeenCalledTimes(2);
      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
        messageId: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });
    });

    it('skip nếu mid rỗng / không phải array', async () => {
      await fbService.handleFbDeliveryReceipts(channel, []);
      await fbService.handleFbDeliveryReceipts(channel, null as any);
      await fbService.handleFbDeliveryReceipts(channel, undefined as any);

      expect(mockInboxService.findOutboundMessageByRemoteId).not.toHaveBeenCalled();
      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('skip nếu message không tồn tại trong DB', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue(null);

      await fbService.handleFbDeliveryReceipts(channel, ['unknown-mid']);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitMessageStatus).not.toHaveBeenCalled();
    });

    it('idempotent: skip nếu status đã là "delivered"', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });

      await fbService.handleFbDeliveryReceipts(channel, ['mid-A']);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('idempotent: skip nếu status đã là "read" (không overwrite)', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'read',
      });

      await fbService.handleFbDeliveryReceipts(channel, ['mid-A']);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });

    it('error trong 1 receipt không break batch', async () => {
      mockInboxService.findOutboundMessageByRemoteId
        .mockRejectedValueOnce(new Error('DB blip'))
        .mockResolvedValueOnce({ id: 'm-2', conversationId: 'conv-2', status: 'sent' });

      await fbService.handleFbDeliveryReceipts(channel, ['mid-A', 'mid-B']);

      expect(mockPrisma.message.update).toHaveBeenCalledTimes(1);
      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledTimes(1);
    });
  });

  // ─── Instagram ───
  describe('IgBridgeService.handleIgDeliveryReceipts', () => {
    it('gọi findOutboundMessageByRemoteId với platform="instagram"', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'sent',
      });

      await igService.handleIgDeliveryReceipts(channel, ['mid-IG']);

      // Quan trọng: platform='instagram' (KHÔNG phải 'facebook')
      expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenCalledWith('t-1', 'instagram', 'mid-IG');
      expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
        messageId: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });
    });

    it('idempotent + skip cases giống FB', async () => {
      mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
        id: 'm-1', conversationId: 'conv-1', status: 'delivered',
      });

      await igService.handleIgDeliveryReceipts(channel, ['mid-IG']);

      expect(mockPrisma.message.update).not.toHaveBeenCalled();
    });
  });
});

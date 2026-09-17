import { Test, TestingModule } from '@nestjs/testing';
import { TelegramListenerService } from '../telegram-bridge/telegram-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ConfigService } from '@nestjs/config';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

/**
 * Unit tests cho Telegram read receipt handler (Phase 2).
 *
 * Cover:
 * - handleTelegramReadReceipt: map maxId → messageId, update DB + emit WS 'read'
 * - 'sent'/'delivered' → 'read' OK; idempotent skip nếu đã 'read'
 * - Skip nếu remoteId rỗng / message không tồn tại
 * - deliveredAt = readAt = now() (vì TG không có delivery event riêng)
 */
describe('TelegramListenerService — Phase 2 read receipt', () => {
  let service: TelegramListenerService;
  let mockPrisma: any;
  let mockInboxService: any;
  let mockInboxGateway: any;

  const channel = { id: 'ch-1', tenantId: 't-1', name: 'TG Bot', uid: 'tg-1' };

  beforeEach(async () => {
    mockPrisma = {
      message: {
        update: jest.fn().mockResolvedValue({ id: 'm-1', status: 'read' }),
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
        TelegramListenerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: R2Service, useValue: {} },
        { provide: MediaSignService, useValue: {} },
        { provide: ConfigService, useValue: { get: () => 'true' } },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<TelegramListenerService>(TelegramListenerService);
  });

  it('update DB + emit WS với status="read" khi message tồn tại', async () => {
    mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
      id: 'm-1', conversationId: 'conv-1', status: 'sent',
    });

    await service.handleTelegramReadReceipt(channel, 'tg-msg-100');

    expect(mockInboxService.findOutboundMessageByRemoteId).toHaveBeenCalledWith('t-1', 'telegram', 'tg-msg-100');
    expect(mockPrisma.message.update).toHaveBeenCalledWith({
      where: { id: 'm-1' },
      data: expect.objectContaining({
        status: 'read',
        readAt: expect.any(Date),
        deliveredAt: expect.any(Date),
      }),
    });
    // deliveredAt và readAt cùng instant (TG không có delivery event riêng)
    const call = mockPrisma.message.update.mock.calls[0][0];
    expect(call.data.readAt).toEqual(call.data.deliveredAt);

    expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', {
      messageId: 'm-1', conversationId: 'conv-1', status: 'read',
    });
  });

  it('KHÔNG skip nếu status="sent" (promote lên read)', async () => {
    mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
      id: 'm-1', conversationId: 'conv-1', status: 'sent',
    });

    await service.handleTelegramReadReceipt(channel, 'tg-msg-100');

    expect(mockPrisma.message.update).toHaveBeenCalled();
    expect(mockInboxGateway.emitMessageStatus).toHaveBeenCalledWith('t-1', expect.objectContaining({ status: 'read' }));
  });

  it('idempotent: skip nếu status đã là "read"', async () => {
    mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue({
      id: 'm-1', conversationId: 'conv-1', status: 'read',
    });

    await service.handleTelegramReadReceipt(channel, 'tg-msg-100');

    expect(mockPrisma.message.update).not.toHaveBeenCalled();
    expect(mockInboxGateway.emitMessageStatus).not.toHaveBeenCalled();
  });

  it('skip nếu remoteId rỗng', async () => {
    await service.handleTelegramReadReceipt(channel, '');
    await service.handleTelegramReadReceipt(channel, null as any);
    await service.handleTelegramReadReceipt(channel, undefined as any);

    expect(mockInboxService.findOutboundMessageByRemoteId).not.toHaveBeenCalled();
    expect(mockPrisma.message.update).not.toHaveBeenCalled();
  });

  it('skip nếu message không tồn tại trong DB', async () => {
    mockInboxService.findOutboundMessageByRemoteId.mockResolvedValue(null);

    await service.handleTelegramReadReceipt(channel, 'unknown');

    expect(mockPrisma.message.update).not.toHaveBeenCalled();
    expect(mockInboxGateway.emitMessageStatus).not.toHaveBeenCalled();
  });

  it('error trong 1 receipt không throw ra ngoài (catch ở caller)', async () => {
    mockInboxService.findOutboundMessageByRemoteId.mockRejectedValue(new Error('DB blip'));

    // Caller (addEventHandler) có try/catch riêng; method này cũng có try/catch
    // để log + swallow, không propagate để caller không cần try/catch quanh nó.
    await expect(service.handleTelegramReadReceipt(channel, 'tg-msg-100')).resolves.toBeUndefined();
    expect(mockPrisma.message.update).not.toHaveBeenCalled();
  });
});

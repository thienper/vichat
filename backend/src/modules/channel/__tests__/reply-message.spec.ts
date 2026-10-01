import { Test, TestingModule } from '@nestjs/testing';
import { FbBridgeService } from '../fb-bridge/fb-bridge.service';
import { IgBridgeService } from '../ig-bridge/ig-bridge.service';
import { TelegramBridgeService } from '../telegram-bridge/telegram-bridge.service';
import { TelegramListenerService } from '../telegram-bridge/telegram-listener.service';
import { ZaloBridgeService } from '../zalo-bridge/zalo-bridge.service';
import { ZaloListenerService } from '../zalo-bridge/zalo-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { CommentAutoReplyService } from '../comment-auto-reply/comment-auto-reply.service';
import { ConfigService } from '@nestjs/config';
import * as platformFetchModule from '../../../infra/platform-fetch';

import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';

describe('Cross-Platform Reply Message Synchronization', () => {
  let fbService: FbBridgeService;
  let igService: IgBridgeService;
  let tgService: TelegramBridgeService;
  let zaloService: ZaloBridgeService;

  let mockPrisma: any;
  let mockInboxService: any;
  let mockInboxGateway: any;
  let mockTgListener: any;
  let mockZaloListener: any;

  beforeEach(async () => {
    mockPrisma = {
      channel: {
        update: jest.fn().mockResolvedValue({}),
        findFirst: jest.fn(),
      },
      message: {
        update: jest.fn().mockResolvedValue({}),
      },
    };
    mockInboxService = {
      findOutboundMessageByRemoteId: jest.fn(),
      receiveInboundMessage: jest.fn(),
    };
    mockInboxGateway = {
      emitMessageStatus: jest.fn(),
    };
    mockTgListener = {
      getActiveClient: jest.fn(),
    };
    mockZaloListener = {
      getActiveZaloApi: jest.fn(),
      registerSentZaloMsg: jest.fn(),
      markViechatSent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FbBridgeService,
        IgBridgeService,
        TelegramBridgeService,
        ZaloBridgeService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
        { provide: CommentAutoReplyService, useValue: {} },
        { provide: TelegramListenerService, useValue: mockTgListener },
        { provide: ZaloListenerService, useValue: mockZaloListener },
        { provide: R2Service, useValue: {} },
        { provide: MediaSignService, useValue: { signUrl: jest.fn((u) => u) } },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'TELEGRAM_API_ID') return '12345';
              if (key === 'TELEGRAM_API_HASH') return 'abcdef';
              return null;
            }),
          },
        },
      ],
    }).compile();

    fbService = module.get<FbBridgeService>(FbBridgeService);
    igService = module.get<IgBridgeService>(IgBridgeService);
    tgService = module.get<TelegramBridgeService>(TelegramBridgeService);
    zaloService = module.get<ZaloBridgeService>(ZaloBridgeService);

    jest.clearAllMocks();
  });

  describe('Facebook Send API reply_to', () => {
    it('includes reply_to.mid in payload when replyToRemoteId is provided (text)', async () => {
      const mockFetch = jest.spyOn(platformFetchModule, 'platformFetch').mockResolvedValue({
        ok: true,
        status: 200,
        latencyMs: 50,
        data: { message_id: 'm_sent_123' },
      });

      const res = await fbService.sendMessage(
        'EAAB_test_token',
        'psid_123',
        'Câu trả lời của shop',
        undefined,
        'm_target_reply_456',
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('m_sent_123');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.objectContaining({
          platform: 'facebook',
          body: {
            recipient: { id: 'psid_123' },
            messaging_type: 'RESPONSE',
            message: {
              text: 'Câu trả lời của shop',
            },
            reply_to: { mid: 'm_target_reply_456' },
          },
        }),
      );

      mockFetch.mockRestore();
    });

    it('gracefully falls back to sending message without reply_to if Meta rejects mid', async () => {
      const mockFetch = jest
        .spyOn(platformFetchModule, 'platformFetch')
        .mockResolvedValueOnce({
          ok: false,
          kind: 'non-retryable',
          status: 400,
          latencyMs: 50,
          errorBody: {
            error: {
              message: 'Invalid keys "reply_to"',
              code: 100,
            },
          },
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          latencyMs: 40,
          data: { message_id: 'm_fallback_ok' },
        });

      const res = await fbService.sendMessage(
        'EAAB_test_token',
        'psid_123',
        'Câu trả lời fallback',
        undefined,
        'm_invalid_target_456',
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('m_fallback_ok');
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenLastCalledWith(
        expect.objectContaining({
          platform: 'facebook',
          body: {
            recipient: { id: 'psid_123' },
            messaging_type: 'RESPONSE',
            message: {
              text: 'Câu trả lời fallback',
            },
          },
        }),
      );

      mockFetch.mockRestore();
    });

    it('does not include reply_to when replyToRemoteId is not provided', async () => {
      const mockFetch = jest.spyOn(platformFetchModule, 'platformFetch').mockResolvedValue({
        ok: true,
        status: 200,
        latencyMs: 50,
        data: { message_id: 'm_sent_999' },
      });

      const res = await fbService.sendMessage(
        'EAAB_test_token',
        'psid_123',
        'Tin nhắn thường',
      );

      expect(res.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.objectContaining({
          body: {
            recipient: { id: 'psid_123' },
            messaging_type: 'RESPONSE',
            message: {
              text: 'Tin nhắn thường',
            },
          },
        }),
      );

      mockFetch.mockRestore();
    });
  });

  describe('Instagram Send API reply_to', () => {
    it('includes reply_to.mid in payload when replyToRemoteId is provided', async () => {
      const mockFetch = jest.spyOn(platformFetchModule, 'platformFetch').mockResolvedValue({
        ok: true,
        status: 200,
        latencyMs: 50,
        data: { message_id: 'ig_sent_123' },
      });

      const res = await igService.sendMessage(
        'IGAA_test_token',
        'igsid_123',
        'Phản hồi trên Instagram',
        undefined,
        'ig_reply_target_789',
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('ig_sent_123');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.objectContaining({
          platform: 'instagram',
          body: {
            recipient: { id: 'igsid_123' },
            message: {
              text: 'Phản hồi trên Instagram',
            },
            reply_to: { mid: 'ig_reply_target_789' },
          },
        }),
      );

      mockFetch.mockRestore();
    });
  });

  describe('Telegram Send API replyTo', () => {
    it('passes replyTo integer ID to GramJS client.sendMessage', async () => {
      const mockClient = {
        sendMessage: jest.fn().mockResolvedValue({ id: 1002 }),
      };
      mockTgListener.getActiveClient.mockReturnValue(mockClient);

      const res = await tgService.sendMessage(
        'valid-session',
        'user_123456',
        'Chào bạn qua Telegram',
        undefined,
        'ch-tg-1',
        '987',
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('1002');
      expect(mockClient.sendMessage).toHaveBeenCalledWith(
        '123456',
        expect.objectContaining({
          message: 'Chào bạn qua Telegram',
          replyTo: 987,
        }),
      );
    });
  });

  describe('Zalo Send API quote', () => {
    it('passes quote structure with msgId, cliMsgId, content, uidFrom to active Zalo api', async () => {
      const mockZaloApi = {
        sendMessage: jest.fn().mockResolvedValue({ msgId: 'zalo-res-999' }),
      };
      mockZaloListener.getActiveZaloApi.mockReturnValue(mockZaloApi);

      const fakeCookie = JSON.stringify({ cookie: 'fake_cookie=123', imei: 'fake_imei' });
      const res = await zaloService.sendMessage(
        fakeCookie,
        'user_zalo_target_uid',
        'Phản hồi báo giá',
        undefined,
        'ch-zalo-1',
        'remote-zalo-msg-555',
        { content: 'Bao nhiêu tiền vậy shop?', ts: 1700000000000, senderUid: 'user_zalo_target_uid' },
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('zalo-res-999');
      expect(mockZaloApi.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          msg: 'Phản hồi báo giá',
          quote: expect.objectContaining({
            msgId: 'remote-zalo-msg-555',
            cliMsgId: 'remote-zalo-msg-555',
            content: 'Bao nhiêu tiền vậy shop?',
          }),
        }),
        'zalo_target_uid',
        0,
      );
    });

    it('gracefully falls back to sending message without quote if Zalo quote fails with code 114', async () => {
      const quoteError = new Error('Quote expired or not found');
      (quoteError as any).code = 114; // Zalo error code for invalid/expired quote
      const mockZaloApi = {
        sendMessage: jest
          .fn()
          .mockRejectedValueOnce(quoteError)
          .mockResolvedValueOnce({ msgId: 'zalo-fallback-ok' }),
      };
      mockZaloListener.getActiveZaloApi.mockReturnValue(mockZaloApi);

      const fakeCookie = JSON.stringify({ cookie: 'fake_cookie=123', imei: 'fake_imei' });
      const res = await zaloService.sendMessage(
        fakeCookie,
        'user_zalo_target_uid',
        'Phản hồi',
        undefined,
        'ch-zalo-1',
        'old-expired-msg-id',
        { content: 'Tin nhắn cũ' },
      );

      expect(res.success).toBe(true);
      expect(res.remoteId).toBe('zalo-fallback-ok');
      expect(mockZaloApi.sendMessage).toHaveBeenCalledTimes(2);
      expect(mockZaloApi.sendMessage).toHaveBeenLastCalledWith(
        { msg: 'Phản hồi' },
        'zalo_target_uid',
        0,
      );
    });
  });
});

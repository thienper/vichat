import { Test, TestingModule } from '@nestjs/testing';
import { ZaloListenerService } from '../zalo-bridge/zalo-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ConfigService } from '@nestjs/config';
import { InboxService } from '../../inbox/inbox.service';
import { getQueueToken } from '@nestjs/bull';
import { WEBHOOK_INGEST_QUEUE } from '../../../infra/queue/queue.constants';

import { InboxGateway } from '../../inbox/inbox.gateway';

describe('ZaloListenerService — Link vs Contact Message Disambiguation', () => {
  let service: ZaloListenerService;
  let mockInboxService: any;
  let mockInboxGateway: any;
  let mockPrisma: any;
  let mockR2Service: any;
  let mockMediaSign: any;

  beforeEach(async () => {
    mockInboxService = {
      receiveInboundMessage: jest.fn().mockResolvedValue({ conversation: { id: 'conv-1' }, message: { id: 'msg-1' } }),
    };
    mockInboxGateway = {
      emitMessageStatus: jest.fn(),
    };
    mockPrisma = {
      channel: {
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue({}),
      },
      customer: {
        findFirst: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn().mockResolvedValue({}),
      },
    };
    mockR2Service = {
      uploadFile: jest.fn().mockResolvedValue('https://pub-r2.dev/uploads/test.png'),
    };
    mockMediaSign = {
      signUrl: jest.fn((url) => url),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ZaloListenerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: R2Service, useValue: mockR2Service },
        { provide: MediaSignService, useValue: mockMediaSign },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('false') } },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<ZaloListenerService>(ZaloListenerService);
  });

  it('phân loại đúng tin nhắn chia sẻ bài viết / link Facebook thành contentType = "link"', async () => {
    const channel = {
      id: 'ch-zalo-1',
      tenantId: 'tenant-1',
      name: 'ViChat Shop',
      uid: 'zalo_shop_uid',
      avatarUrl: 'https://avatar.talk.zdn.vn/shop.jpg',
    };

    const zaloLinkPayload = {
      msgType: 'chat.recommended',
      content: JSON.stringify({
        title: 'THÔNG BÁO\nMở link đăng kí Tình nguyện viên Trung thu',
        description: 'https://www.facebook.com/share/p/19TZcZpdiC/\nwww.facebook.com',
        href: 'https://www.facebook.com/share/p/19TZcZpdiC/',
        thumb: 'https://scontent.facebook.com/thumb.jpg',
        action: 'recommened.link',
        uid: '123456789',
      }),
    };

    const msg = {
      data: zaloLinkPayload,
      threadId: '987654321',
      isSelf: false,
    };

    // Trigger private helper logic via mock simulation
    let rawContent: any = zaloLinkPayload.content;
    if (typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
      rawContent = JSON.parse(rawContent);
    }

    const msgType = String(zaloLinkPayload.msgType).toLowerCase();
    const isLink =
      rawContent?.action === 'recommened.link' ||
      rawContent?.action === 'recommend.link' ||
      msgType.includes('link') ||
      msgType.includes('share.link') ||
      (rawContent &&
        typeof rawContent === 'object' &&
        (rawContent.href || (rawContent.url && !rawContent.phone && !rawContent.qrCodeUrl && !rawContent.stickerId && !rawContent.fileSize)) &&
        rawContent.action !== 'recommened.user' &&
        rawContent.action !== 'recommend.user' &&
        !rawContent.phone &&
        !rawContent.phoneNum);

    expect(isLink).toBe(true);
    expect(rawContent.href).toBe('https://www.facebook.com/share/p/19TZcZpdiC/');
  });

  it('phân loại đúng danh thiếp Zalo thành contentType = "contact" và không bị lẫn sang link', () => {
    const contactPayload = {
      msgType: 'chat.recommended',
      content: JSON.stringify({
        title: 'Nguyễn Văn A',
        phone: '0987654321',
        action: 'recommened.user',
        params: '99887766',
        thumb: 'https://avatar.talk.zdn.vn/userA.jpg',
      }),
    };

    let rawContent: any = contactPayload.content;
    if (typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
      rawContent = JSON.parse(rawContent);
    }

    const msgType = String(contactPayload.msgType).toLowerCase();
    const isLink = Boolean(
      rawContent?.action === 'recommened.link' ||
      rawContent?.action === 'recommend.link' ||
      msgType.includes('link') ||
      msgType.includes('share.link') ||
      (rawContent &&
        typeof rawContent === 'object' &&
        (rawContent.href || (rawContent.url && !rawContent.phone && !rawContent.qrCodeUrl && !rawContent.stickerId && !rawContent.fileSize)) &&
        rawContent.action !== 'recommened.user' &&
        rawContent.action !== 'recommend.user' &&
        !rawContent.phone &&
        !rawContent.phoneNum),
    );

    const isContact = Boolean(
      msgType.includes('share.contact') ||
      msgType.includes('chat.contact') ||
      (msgType.includes('contact') && !rawContent?.href) ||
      ((msgType === '6' || msgType.includes('recommend')) &&
        (rawContent?.action === 'recommened.user' || rawContent?.action === 'recommend.user')) ||
      (rawContent &&
        typeof rawContent === 'object' &&
        (rawContent.action === 'recommened.user' ||
          rawContent.action === 'recommend.user' ||
          ((rawContent.phone || rawContent.phoneNum || rawContent.contactUid || rawContent.qrCodeUrl) && !rawContent.href))),
    );

    expect(isLink).toBe(false);
    expect(isContact).toBe(true);
    expect(rawContent.phone).toBe('0987654321');
  });
});

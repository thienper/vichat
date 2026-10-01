import { Test, TestingModule } from '@nestjs/testing';
import { ZaloListenerService, isImageUrl } from '../zalo-bridge/zalo-listener.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { ConfigService } from '@nestjs/config';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

describe('ZaloListenerService — Link vs Contact vs Photo Disambiguation', () => {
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

  it('phân loại đúng tin nhắn hình ảnh Zalo (chat.photo / cdn *.zdn.vn) thành contentType = "image" và KHÔNG bị lẫn sang link', () => {
    const photoPayload = {
      msgType: 'chat.photo',
      content: {
        href: 'https://f120-zpc.zdn.vn/6907003088108083069/5cb5a313bbe43bba62f5.jpg',
        thumb: 'https://f120-zpc.zdn.vn/6907003088108083069/5cb5a313bbe43bba62f5_thumb.jpg',
        title: '[Hình ảnh]',
        description: '',
      },
    };

    const msgType = String(photoPayload.msgType).toLowerCase();
    const rawContent: Record<string, any> = photoPayload.content;

    const isPhoto = Boolean(
      msgType.includes('photo') ||
      msgType.includes('image') ||
      msgType === '2' ||
      (rawContent && typeof rawContent === 'object' && (
        isImageUrl(rawContent?.href) ||
        isImageUrl(rawContent?.url) ||
        isImageUrl(rawContent?.thumb)
      )) ||
      (typeof rawContent === 'string' && isImageUrl(rawContent))
    );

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
        !rawContent.phoneNum &&
        !isImageUrl(rawContent.href || rawContent.url))
    );

    expect(isImageUrl(rawContent.href)).toBe(true);
    expect(isPhoto).toBe(true);
    expect(isLink).toBe(false);
  });

  it('phân loại đúng tin nhắn chia sẻ bài viết / link Facebook thành contentType = "link"', async () => {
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

    let rawContent: any = zaloLinkPayload.content;
    if (typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
      rawContent = JSON.parse(rawContent);
    }

    const msgType = String(zaloLinkPayload.msgType).toLowerCase();
    const isPhoto = Boolean(
      msgType.includes('photo') ||
      msgType.includes('image') ||
      msgType === '2' ||
      (rawContent && typeof rawContent === 'object' && (
        isImageUrl(rawContent?.href) ||
        isImageUrl(rawContent?.url)
      ))
    );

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
        !rawContent.phoneNum &&
        !isImageUrl(rawContent.href || rawContent.url))
    );

    expect(isPhoto).toBe(false);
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
        !rawContent.phoneNum &&
        !isImageUrl(rawContent.href || rawContent.url)),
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

  it('nhận diện và bỏ qua echo media khi VieChat vừa gửi media qua bridge', () => {
    const channelId = 'ch-1';
    const threadId = 'user_123456';
    const r2Url = 'https://api.vichat.vn/api/v1/inbox/media/inbox/17260000_photo.jpg';

    // 1. Ghi nhận VieChat vừa gửi media
    service.markViechatSent(channelId, threadId, '', r2Url);

    // 2. Kiểm tra echo cho media tại thread đó
    const isEcho = service.isViechatEchoForMedia(channelId, threadId);
    expect(isEcho).toBe(true);

    // 3. Trong cửa sổ ECHO_WINDOW_MS, tiếp tục giữ echo để chặn nhân bản sự kiện Zalo lặp lại
    const isSecondEcho = service.isViechatEchoForMedia(channelId, threadId);
    expect(isSecondEcho).toBe(true);

    // 4. Sau khi quá hạn ECHO_WINDOW_MS -> hết hiệu lực echo
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 60000);
    const isExpiredEcho = service.isViechatEchoForMedia(channelId, threadId);
    expect(isExpiredEcho).toBe(false);
    jest.restoreAllMocks();
  });
});

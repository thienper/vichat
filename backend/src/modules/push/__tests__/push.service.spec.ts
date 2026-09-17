import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PushService } from '../push.service';
import { PrismaService } from '../../../infra/prisma.service';
import * as webpush from 'web-push';

jest.mock('web-push', () => ({
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn(),
}));

describe('PushService', () => {
  let service: PushService;
  let prismaService: jest.Mocked<PrismaService>;
  let configService: jest.Mocked<ConfigService>;

  const mockPrisma = {
    pushSubscription: {
      upsert: jest.fn(),
      deleteMany: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === 'VAPID_PUBLIC_KEY') return 'test_public_key';
      if (key === 'VAPID_PRIVATE_KEY') return 'test_private_key';
      if (key === 'VAPID_SUBJECT_MAIL') return 'mailto:test@vichat.click';
      return null;
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PushService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<PushService>(PushService);
    prismaService = module.get(PrismaService);
    configService = module.get(ConfigService);
    service.onModuleInit();
  });

  it('should be defined and initialized with VAPID details', () => {
    expect(service).toBeDefined();
    expect(webpush.setVapidDetails).toHaveBeenCalledWith(
      'mailto:test@vichat.click',
      'test_public_key',
      'test_private_key',
    );
    expect(service.getPublicKey()).toEqual({
      publicKey: 'test_public_key',
      isConfigured: true,
    });
  });

  describe('subscribe', () => {
    it('should upsert push subscription in database', async () => {
      mockPrisma.pushSubscription.upsert.mockResolvedValue({
        id: 'sub-123',
        userId: 'user-1',
        tenantId: 'tenant-1',
        endpoint: 'https://push.example.com/sub/1',
        p256dh: 'key_p256dh',
        auth: 'key_auth',
        userAgent: 'Mozilla/5.0',
      });

      const result = await service.subscribe('user-1', 'tenant-1', {
        endpoint: 'https://push.example.com/sub/1',
        keys: { p256dh: 'key_p256dh', auth: 'key_auth' },
        userAgent: 'Mozilla/5.0',
      });

      expect(result).toEqual({ success: true, id: 'sub-123' });
      expect(mockPrisma.pushSubscription.upsert).toHaveBeenCalledWith({
        where: { endpoint: 'https://push.example.com/sub/1' },
        create: expect.objectContaining({
          userId: 'user-1',
          tenantId: 'tenant-1',
          endpoint: 'https://push.example.com/sub/1',
        }),
        update: expect.objectContaining({
          userId: 'user-1',
          tenantId: 'tenant-1',
        }),
      });
    });
  });

  describe('unsubscribe', () => {
    it('should delete subscription by endpoint and userId', async () => {
      mockPrisma.pushSubscription.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.unsubscribe('user-1', 'https://push.example.com/sub/1');

      expect(result).toEqual({ success: true });
      expect(mockPrisma.pushSubscription.deleteMany).toHaveBeenCalledWith({
        where: {
          endpoint: 'https://push.example.com/sub/1',
          userId: 'user-1',
        },
      });
    });
  });

  describe('ping', () => {
    it('should update lastSeenAt timestamp', async () => {
      mockPrisma.pushSubscription.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.ping('user-1', 'https://push.example.com/sub/1');

      expect(result).toEqual({ success: true });
      expect(mockPrisma.pushSubscription.updateMany).toHaveBeenCalledWith({
        where: {
          endpoint: 'https://push.example.com/sub/1',
          userId: 'user-1',
        },
        data: {
          lastSeenAt: expect.any(Date),
        },
      });
    });
  });

  describe('sendToUser', () => {
    it('should send push notification to user devices', async () => {
      mockPrisma.pushSubscription.findMany.mockResolvedValue([
        {
          id: 'sub-1',
          userId: 'user-1',
          tenantId: 'tenant-1',
          endpoint: 'https://push.example.com/sub/1',
          p256dh: 'key_1',
          auth: 'auth_1',
          lastSeenAt: new Date(Date.now() - 60000), // 60s ago
        },
      ]);
      (webpush.sendNotification as jest.Mock).mockResolvedValue({});

      const summary = await service.sendToUser(
        'user-1',
        {
          title: 'Tin nhắn mới',
          body: 'Nội dung tin nhắn',
          url: '/dashboard/inbox?conversationId=c1',
        },
        { skipIfRecentActive: true, activeThresholdSeconds: 30 },
      );

      expect(summary).toEqual({ total: 1, sent: 1, failed: 0, removed: 0 });
      expect(webpush.sendNotification).toHaveBeenCalledTimes(1);
    });

    it('should skip notification if device was active within threshold', async () => {
      mockPrisma.pushSubscription.findMany.mockResolvedValue([
        {
          id: 'sub-1',
          userId: 'user-1',
          tenantId: 'tenant-1',
          endpoint: 'https://push.example.com/sub/1',
          p256dh: 'key_1',
          auth: 'auth_1',
          lastSeenAt: new Date(Date.now() - 10000), // 10s ago (< 30s)
        },
      ]);

      const summary = await service.sendToUser(
        'user-1',
        {
          title: 'Tin nhắn mới',
          body: 'Nội dung tin nhắn',
        },
        { skipIfRecentActive: true, activeThresholdSeconds: 30 },
      );

      expect(summary).toEqual({ total: 1, sent: 0, failed: 0, removed: 0 });
      expect(webpush.sendNotification).not.toHaveBeenCalled();
    });

    it('should delete subscription when receiving 410 Gone error', async () => {
      mockPrisma.pushSubscription.findMany.mockResolvedValue([
        {
          id: 'sub-dead',
          userId: 'user-1',
          tenantId: 'tenant-1',
          endpoint: 'https://push.example.com/sub/dead',
          p256dh: 'key_dead',
          auth: 'auth_dead',
          lastSeenAt: null,
        },
      ]);
      const error410 = new Error('Subscription expired');
      (error410 as any).statusCode = 410;
      (webpush.sendNotification as jest.Mock).mockRejectedValue(error410);
      mockPrisma.pushSubscription.delete.mockResolvedValue({});

      const summary = await service.sendToUser('user-1', {
        title: 'Tin nhắn mới',
        body: 'Nội dung',
      });

      expect(summary).toEqual({ total: 1, sent: 0, failed: 1, removed: 1 });
      expect(mockPrisma.pushSubscription.delete).toHaveBeenCalledWith({
        where: { id: 'sub-dead' },
      });
    });
  });
});

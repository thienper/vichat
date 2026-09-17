import { Test, TestingModule } from '@nestjs/testing';
import { PushController } from '../push.controller';
import { PushService } from '../push.service';

describe('PushController', () => {
  let controller: PushController;
  let service: jest.Mocked<PushService>;

  const mockUser = {
    id: 'user-1',
    tenantId: 'tenant-1',
    email: 'user@vichat.click',
    role: 'staff',
  };

  const mockPushService = {
    getPublicKey: jest.fn(),
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
    ping: jest.fn(),
    sendToUser: jest.fn(),
    getUserEndpoints: jest.fn(),
    sendPayloadlessDiag: jest.fn(),
    generateEndpointToken: jest.fn().mockReturnValue('mock-endpoint-token-abc'),
    validateEndpointToken: jest.fn().mockReturnValue(true),
    findUserByEndpoint: jest.fn(),
    getUnreadSummary: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PushController],
      providers: [
        { provide: PushService, useValue: mockPushService },
      ],
    }).compile();

    controller = module.get<PushController>(PushController);
    service = module.get(PushService);
  });

  it('should return push configuration', () => {
    mockPushService.getPublicKey.mockReturnValue({
      publicKey: 'test_key',
      isConfigured: true,
    });

    const result = controller.getConfig();
    expect(result).toEqual({ publicKey: 'test_key', isConfigured: true });
    expect(mockPushService.getPublicKey).toHaveBeenCalled();
  });

  it('should subscribe device for current user', async () => {
    mockPushService.subscribe.mockResolvedValue({ success: true, id: 'sub-1' });

    const dto = {
      endpoint: 'https://push.example.com/sub/1',
      keys: { p256dh: 'p256', auth: 'auth' },
      userAgent: 'Chrome',
    };

    const result = await controller.subscribe(mockUser, dto);
    expect(result).toEqual({ success: true, id: 'sub-1', endpointToken: 'mock-endpoint-token-abc' });
    expect(mockPushService.subscribe).toHaveBeenCalledWith(
      'user-1',
      'tenant-1',
      dto,
    );
  });

  it('should unsubscribe device', async () => {
    mockPushService.unsubscribe.mockResolvedValue({ success: true });

    const result = await controller.unsubscribe(mockUser, {
      endpoint: 'https://push.example.com/sub/1',
    });

    expect(result).toEqual({ success: true });
    expect(mockPushService.unsubscribe).toHaveBeenCalledWith(
      'user-1',
      'https://push.example.com/sub/1',
    );
  });

  it('should handle ping heartbeat', async () => {
    mockPushService.ping.mockResolvedValue({ success: true });

    const result = await controller.ping(mockUser, {
      endpoint: 'https://push.example.com/sub/1',
    });

    expect(result).toEqual({ success: true });
    expect(mockPushService.ping).toHaveBeenCalledWith(
      'user-1',
      'https://push.example.com/sub/1',
    );
  });

  it('should send test push via payloadless diagnostic', async () => {
    mockPushService.getUserEndpoints.mockResolvedValue([
      'https://web.push.apple.com/sub/ios-1',
      'https://fcm.googleapis.com/fcm/send/android-1',
    ]);
    mockPushService.sendPayloadlessDiag
      .mockResolvedValueOnce({ httpCode: 201 })
      .mockResolvedValueOnce({ httpCode: 201 });

    const result = await controller.testPush(mockUser, {
      title: 'Custom Title',
      body: 'Custom Body',
    });

    expect(result.success).toBe(true);
    expect(result.result).toEqual({ total: 2, sent: 2, failed: 0 });
    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics![0].httpCode).toBe(201);
    expect(mockPushService.getUserEndpoints).toHaveBeenCalledWith('user-1');
    expect(mockPushService.sendPayloadlessDiag).toHaveBeenCalledTimes(2);
  });

  it('should return diagnostics with failed endpoints', async () => {
    mockPushService.getUserEndpoints.mockResolvedValue([
      'https://web.push.apple.com/sub/ios-1',
    ]);
    mockPushService.sendPayloadlessDiag.mockResolvedValue({ httpCode: 403, error: 'Forbidden' });

    const result = await controller.testPush(mockUser, {});

    expect(result.success).toBe(false);
    expect(result.result).toEqual({ total: 1, sent: 0, failed: 1 });
    expect(result.diagnostics![0].httpCode).toBe(403);
  });
});

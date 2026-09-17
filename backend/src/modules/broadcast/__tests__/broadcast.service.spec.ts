import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { BroadcastService } from '../broadcast.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { RateLimitService } from '../../rate-limit/rate-limit.service';
import { PackageFeaturesService } from '../../package-features/package-features.service';
import { OUTBOUND_SEND_QUEUE } from '../../../infra/queue/queue.constants';

describe('BroadcastService', () => {
  let service: BroadcastService;
  let prisma: any;
  let inboxService: any;
  let rateLimitService: any;
  let outboundQueue: any;

  const mockCampaign = {
    id: 'camp-1',
    tenantId: 'tenant-1',
    name: 'Khuyến mãi 2/9',
    type: 'text',
    platform: 'all',
    channelId: null,
    audienceType: 'all',
    audienceFilter: null,
    messageContent: 'Chào {ten}, shop gửi voucher 20%!',
    mediaUrl: null,
    scheduledAt: null,
    isImmediate: false,
    intervalSeconds: 3,
    status: 'draft',
    totalRecipients: 2,
    sentCount: 0,
    failedCount: 0,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      broadcastCampaign: {
        create: jest.fn().mockResolvedValue(mockCampaign),
        findMany: jest.fn().mockResolvedValue([mockCampaign]),
        findFirst: jest.fn().mockResolvedValue(mockCampaign),
        findUnique: jest.fn().mockResolvedValue(mockCampaign),
        update: jest.fn().mockResolvedValue(mockCampaign),
        delete: jest.fn().mockResolvedValue(mockCampaign),
      },
      broadcastRecipient: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        update: jest.fn().mockResolvedValue({ id: 'rec-1' }),
        count: jest.fn().mockResolvedValue(0),
      },
      customer: {
        findMany: jest.fn().mockResolvedValue([{ id: 'cust-1' }, { id: 'cust-2' }]),
      },
    };

    inboxService = {
      sendMessage: jest.fn().mockResolvedValue({ id: 'msg-1' }),
    };

    rateLimitService = {
      checkCanSend: jest.fn().mockResolvedValue({ allowed: true }),
      recordSent: jest.fn(),
    };

    outboundQueue = {
      add: jest.fn().mockResolvedValue({ id: 'job-1' }),
      addBulk: jest.fn().mockResolvedValue([{ id: 'job-1' }, { id: 'job-2' }]),
    };

    // PackageFeaturesService stub — cho phép tất cả feature qua (test default).
    const packageFeatures = {
      assertFeature: jest.fn().mockResolvedValue(undefined),
      assertQuota: jest.fn().mockResolvedValue(undefined),
      invalidateTenant: jest.fn(),
      invalidateAll: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastService,
        { provide: PrismaService, useValue: prisma },
        { provide: InboxService, useValue: inboxService },
        { provide: RateLimitService, useValue: rateLimitService },
        { provide: PackageFeaturesService, useValue: packageFeatures },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: outboundQueue },
      ],
    }).compile();

    service = module.get<BroadcastService>(BroadcastService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should estimate audience count', async () => {
    const result = await service.estimateAudience('tenant-1', { audienceType: 'all' });
    expect(result.count).toBe(2);
  });

  it('should create a broadcast campaign', async () => {
    const campaign = await service.createCampaign('tenant-1', 'user-1', {
      name: 'Khuyến mãi 2/9',
      messageContent: 'Chào {ten}',
      audienceType: 'all',
      isImmediate: false,
    });
    expect(campaign).toEqual(mockCampaign);
    expect(prisma.broadcastCampaign.create).toHaveBeenCalled();
    expect(prisma.broadcastRecipient.createMany).toHaveBeenCalled();
  });

  it('should list campaigns with progress', async () => {
    const list = await service.getCampaigns('tenant-1');
    expect(list.length).toBe(1);
    expect(list[0].progress).toBeDefined();
  });

  it('should cancel campaign', async () => {
    await service.cancelCampaign('tenant-1', 'camp-1');
    expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith({
      where: { id: 'camp-1' },
      data: { status: 'cancelled' },
    });
  });
});

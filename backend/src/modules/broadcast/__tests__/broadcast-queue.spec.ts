import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { BroadcastService } from '../broadcast.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { RateLimitService } from '../../rate-limit/rate-limit.service';
import { PackageFeaturesService } from '../../package-features/package-features.service';
import { OUTBOUND_SEND_QUEUE, OUTBOUND_JOB } from '../../../infra/queue/queue.constants';

/**
 * Unit tests cho Phase 2B B1: broadcast outbox pattern.
 *
 * Trước Phase 2B: executeCampaign loop sync gọi inboxService.sendMessage + setTimeout.
 * Sau: chỉ enqueue jobs với jobId stable — worker xử lý async.
 *
 * Cover:
 * - resolve conversation + interpolate text per recipient.
 * - Update recipient.status='enqueued' trước khi enqueue (idempotency).
 * - Skip recipients không có conversation (status='skipped', không enqueue).
 * - addBulk với stable jobId per recipient (BullMQ idempotent).
 * - Revert enqueued → pending nếu addBulk fail.
 * - KHÔNG gọi inboxService.sendMessage (deprecated path).
 */
describe('BroadcastService — Phase 2B outbox pattern', () => {
  let service: BroadcastService;
  let prisma: any;
  let inboxService: any;
  let outboundQueue: any;
  let rateLimitService: any;

  const campaign = {
    id: 'camp-1',
    tenantId: 'tenant-1',
    name: 'Test Campaign',
    status: 'draft',
    channelId: 'ch-1',
    platform: 'all',
    intervalSeconds: 3,
    messageContent: 'Chào {ten}, bạn có voucher 20%!',
    mediaUrl: null,
    startedAt: null,
  };

  const recipients = [
    { id: 'rec-1', customerId: 'cust-1', status: 'pending' },
    { id: 'rec-2', customerId: 'cust-2', status: 'pending' },
  ];

  const fakeConvs: any = {
    'cust-1': {
      id: 'conv-1',
      customerId: 'cust-1',
      channelId: 'ch-1',
      title: 'Hội thoại 1',
      customer: { name: 'An', phone: '0901' },
    },
    'cust-2': {
      id: 'conv-2',
      customerId: 'cust-2',
      channelId: 'ch-1',
      title: 'Hội thoại 2',
      customer: { name: 'Bình', phone: '0902' },
    },
  };

  beforeEach(async () => {
    prisma = {
      broadcastCampaign: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue(campaign),
        // F-8: executeCampaign giờ dùng updateMany atomic claim thay vì findUnique+update.
        // Default mock trả count=1 (claim thành công) cho happy path. Test cancelled/empty
        // sẽ override để trả count=0.
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      broadcastRecipient: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        count: jest.fn().mockResolvedValue(0),
      },
      conversation: {
        findFirst: jest.fn().mockImplementation(({ where }: any) =>
          Promise.resolve(fakeConvs[where.customerId] ?? null),
        ),
      },
    };

    inboxService = { sendMessage: jest.fn() };

    outboundQueue = {
      addBulk: jest.fn().mockResolvedValue([{ id: 'job-1' }, { id: 'job-2' }]),
    };

    rateLimitService = {
      checkCanSend: jest.fn().mockResolvedValue({ allowed: true }),
      recordSent: jest.fn(),
    };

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

  it('happy path: enqueue 1 job / recipient qua addBulk', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients,
    });

    await service.executeCampaign('camp-1');

    expect(outboundQueue.addBulk).toHaveBeenCalledTimes(1);
    const jobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(jobs).toHaveLength(2);
    jobs.forEach((j: any, i: number) => {
      expect(j.name).toBe(OUTBOUND_JOB.SEND_BROADCAST);
      expect(j.opts.jobId).toBe(`broadcast-camp-1-rec-${i + 1}`);
      expect(j.data.campaignId).toBe('camp-1');
      expect(j.data.tenantId).toBe('tenant-1');
    });
  });

  it('KHÔNG gọi inboxService.sendMessage (outbox path thay thế sync loop)', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients,
    });

    await service.executeCampaign('camp-1');

    expect(inboxService.sendMessage).not.toHaveBeenCalled();
  });

  it('Update recipient.status="enqueued" cho mỗi recipient trước enqueue', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients,
    });

    await service.executeCampaign('camp-1');

    // Mỗi recipient phải được update status='enqueued'.
    expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
      where: { id: 'rec-1' },
      data: { status: 'enqueued' },
    });
    expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
      where: { id: 'rec-2' },
      data: { status: 'enqueued' },
    });
  });

  it('Skip recipient không có conversation — update status="skipped", KHÔNG enqueue', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients: [
        { id: 'rec-1', customerId: 'cust-no-conv', status: 'pending' },
        { id: 'rec-2', customerId: 'cust-2', status: 'pending' },
      ],
    });

    await service.executeCampaign('camp-1');

    expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
      where: { id: 'rec-1' },
      data: {
        status: 'skipped',
        errorMessage: expect.stringContaining('Không tìm thấy cuộc hội thoại'),
      },
    });
    // Chỉ 1 job enqueue (cho rec-2).
    const jobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(jobs).toHaveLength(1);
    expect(jobs[0].data.recipientId).toBe('rec-2');
  });

  it('jobId stable theo campaignId+recipientId → BullMQ idempotent', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients,
    });

    await service.executeCampaign('camp-1');
    const jobs1 = outboundQueue.addBulk.mock.calls[0][0];

    outboundQueue.addBulk.mockClear();
    await service.executeCampaign('camp-1');
    const jobs2 = outboundQueue.addBulk.mock.calls[0][0];

    expect(jobs1[0].opts.jobId).toBe(jobs2[0].opts.jobId);
    expect(jobs1[1].opts.jobId).toBe(jobs2[1].opts.jobId);
  });

  it('addBulk fail → revert enqueued → pending + mark campaign paused', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients,
    });
    outboundQueue.addBulk.mockRejectedValue(new Error('Redis down'));

    await expect(service.executeCampaign('camp-1')).rejects.toThrow('Redis down');

    expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
      where: {
        campaignId: 'camp-1',
        status: 'enqueued',
        id: { in: ['rec-1', 'rec-2'] },
      },
      data: { status: 'pending' },
    });
    expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith({
      where: { id: 'camp-1' },
      data: { status: 'paused', errorMessage: expect.stringContaining('Redis down') },
    });
  });

  it('Campaign cancelled → return ngay không enqueue', async () => {
    // F-8: atomic claim. Khi campaign.status='cancelled' không thuộc IN list,
    // updateMany WHERE không match → count=0 → return ngay, không cần load
    // recipients.
    prisma.broadcastCampaign.updateMany.mockResolvedValueOnce({ count: 0 });

    await service.executeCampaign('camp-1');

    expect(outboundQueue.addBulk).not.toHaveBeenCalled();
    expect(prisma.broadcastCampaign.findUnique).not.toHaveBeenCalled();
  });

  it('Empty recipient list → return không enqueue', async () => {
    prisma.broadcastCampaign.findUnique.mockResolvedValue({
      ...campaign,
      recipients: [],
    });

    await service.executeCampaign('camp-1');

    expect(outboundQueue.addBulk).not.toHaveBeenCalled();
  });
});

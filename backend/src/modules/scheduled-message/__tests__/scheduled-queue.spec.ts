import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { ScheduledMessageService } from '../scheduled-message.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { OUTBOUND_SEND_QUEUE } from '../../../infra/queue/queue.constants';

/**
 * Unit tests cho Phase 2B B3: scheduled message outbox pattern.
 *
 * Cover:
 * - processDueMessages enqueue batch jobs qua addBulk (BullMQ idempotent).
 * - jobId stable per run: `scheduled-${msgId}-${scheduledAtEpochMs}`.
 * - Repeat scheduledAt value tạo jobId riêng (mỗi lần chạy = 1 jobId).
 * - WS event emit sau khi enqueue để FE refresh trạng thái.
 * - KHÔNG gọi inboxService.sendMessage đồng bộ (deprecated path).
 */
describe('ScheduledMessageService — Phase 2B outbox pattern', () => {
  let service: ScheduledMessageService;
  let prisma: any;
  let inboxService: any;
  let inboxGateway: any;
  let outboundQueue: any;

  const baseMsg = {
    id: 'sm-1',
    tenantId: 't-1',
    conversationId: 'conv-1',
    channelId: 'ch-1',
    text: 'Hello at 9am',
    mediaUrl: null,
    repeatType: 'ONCE',
    status: 'PENDING',
  };

  beforeEach(async () => {
    prisma = {
      scheduledMessage: {
        findMany: jest.fn(),
        update: jest.fn(),
      },
    };
    inboxService = { sendMessage: jest.fn() };
    inboxGateway = {
      emitScheduledMessageSent: jest.fn(),
    };
    outboundQueue = {
      addBulk: jest.fn().mockResolvedValue([{ id: 'job-1' }, { id: 'job-2' }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduledMessageService,
        { provide: PrismaService, useValue: prisma },
        { provide: InboxService, useValue: inboxService },
        { provide: InboxGateway, useValue: inboxGateway },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: outboundQueue },
      ],
    }).compile();
    service = module.get<ScheduledMessageService>(ScheduledMessageService);
  });

  it('happy path: enqueue batch jobs qua addBulk', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([
      { ...baseMsg, id: 'sm-1', scheduledAt: at },
      { ...baseMsg, id: 'sm-2', scheduledAt: at },
    ]);

    const count = await service.processDueMessages();

    expect(count).toBe(2);
    expect(outboundQueue.addBulk).toHaveBeenCalledTimes(1);
    const jobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(jobs).toHaveLength(2);
  });

  it('jobId stable per run: `scheduled-{msgId}-{scheduledAtEpochMs}`', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);

    await service.processDueMessages();

    const jobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(jobs[0].opts.jobId).toBe(`scheduled-sm-1-${at.getTime()}`);
  });

  it('Repeat với cùng scheduledAt → cùng jobId → BullMQ idempotent (re-enqueue skip)', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);

    await service.processDueMessages();
    const firstCall = outboundQueue.addBulk.mock.calls[0][0];

    jest.clearAllMocks();
    outboundQueue.addBulk.mockResolvedValue([{ id: 'job-1' }]);
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);

    await service.processDueMessages();
    const secondCall = outboundQueue.addBulk.mock.calls[0][0];

    // Cùng jobId → BullMQ skip (addBulk internally handles JobExistsError).
    expect(firstCall[0].opts.jobId).toBe(secondCall[0].opts.jobId);
  });

  it('Repeat khác scheduledAt (next day) → khác jobId', async () => {
    const today = new Date('2026-09-17T09:00:00Z');
    const tomorrow = new Date('2026-09-18T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValueOnce([
      { ...baseMsg, scheduledAt: today },
    ]);

    await service.processDueMessages();
    const firstJobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(firstJobs[0].opts.jobId).toBe(`scheduled-sm-1-${today.getTime()}`);

    jest.clearAllMocks();
    outboundQueue.addBulk.mockResolvedValue([{ id: 'job-2' }]);
    prisma.scheduledMessage.findMany.mockResolvedValueOnce([
      { ...baseMsg, scheduledAt: tomorrow },
    ]);

    await service.processDueMessages();
    const secondJobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(secondJobs[0].opts.jobId).toBe(`scheduled-sm-1-${tomorrow.getTime()}`);
    expect(secondJobs[0].opts.jobId).not.toBe(firstJobs[0].opts.jobId);
  });

  it('Empty due list → return 0 + không enqueue', async () => {
    prisma.scheduledMessage.findMany.mockResolvedValue([]);

    const count = await service.processDueMessages();

    expect(count).toBe(0);
    expect(outboundQueue.addBulk).not.toHaveBeenCalled();
  });

  it('KHÔNG gọi inboxService.sendMessage (outbox path thay thế sync)', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);

    await service.processDueMessages();

    expect(inboxService.sendMessage).not.toHaveBeenCalled();
  });

  it('Job name = SEND_SCHEDULED (worker phân biệt với SEND_MESSAGE/BROADCAST)', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);

    await service.processDueMessages();

    const jobs = outboundQueue.addBulk.mock.calls[0][0];
    expect(jobs[0].name).toBe('send-scheduled');
  });

  it('emit WS cho MỖI scheduled message enqueued (FE refresh banner)', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([
      { ...baseMsg, id: 'sm-1', conversationId: 'conv-1', scheduledAt: at },
      { ...baseMsg, id: 'sm-2', conversationId: 'conv-2', scheduledAt: at },
    ]);

    await service.processDueMessages();

    expect(inboxGateway.emitScheduledMessageSent).toHaveBeenCalledTimes(2);
    expect(inboxGateway.emitScheduledMessageSent).toHaveBeenCalledWith('t-1', {
      conversationId: 'conv-1',
      scheduledMessageId: 'sm-1',
    });
    expect(inboxGateway.emitScheduledMessageSent).toHaveBeenCalledWith('t-1', {
      conversationId: 'conv-2',
      scheduledMessageId: 'sm-2',
    });
  });

  it('addBulk fail → propagate error để caller (cron) handle', async () => {
    const at = new Date('2026-09-17T09:00:00Z');
    prisma.scheduledMessage.findMany.mockResolvedValue([{ ...baseMsg, scheduledAt: at }]);
    outboundQueue.addBulk.mockRejectedValue(new Error('Redis connection lost'));

    await expect(service.processDueMessages()).rejects.toThrow('Redis connection lost');
  });
});

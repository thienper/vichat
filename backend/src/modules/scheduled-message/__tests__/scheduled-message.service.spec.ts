import { Test, TestingModule } from '@nestjs/testing';
import { ScheduledMessageService } from '../scheduled-message.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RepeatType } from '../dto/create-scheduled-message.dto';

describe('ScheduledMessageService', () => {
  let service: ScheduledMessageService;
  let prismaService: any;
  let inboxService: any;
  let inboxGateway: any;

  const mockPrisma = {
    conversation: {
      findFirst: jest.fn(),
    },
    scheduledMessage: {
      count: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockInboxService = {
    sendMessage: jest.fn(),
  };

  const mockInboxGateway = {
    emitConversationUpdated: jest.fn(),
    emitScheduledMessageSent: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduledMessageService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: InboxService, useValue: mockInboxService },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<ScheduledMessageService>(ScheduledMessageService);
    prismaService = module.get(PrismaService);
    inboxService = module.get(InboxService);
    inboxGateway = module.get(InboxGateway);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createScheduledMessage', () => {
    it('should throw BadRequestException if text and mediaUrl are missing', async () => {
      await expect(
        service.createScheduledMessage('tenant-1', 'user-1', {
          conversationId: 'conv-1',
          scheduledAt: new Date(Date.now() + 60000).toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if scheduledAt is in the past', async () => {
      await expect(
        service.createScheduledMessage('tenant-1', 'user-1', {
          conversationId: 'conv-1',
          text: 'Hello',
          scheduledAt: new Date(Date.now() - 60000).toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if conversation is not found', async () => {
      mockPrisma.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.createScheduledMessage('tenant-1', 'user-1', {
          conversationId: 'conv-1',
          text: 'Hello',
          scheduledAt: new Date(Date.now() + 60000).toISOString(),
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if conversation already has 3 pending scheduled messages', async () => {
      mockPrisma.conversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockPrisma.scheduledMessage.count.mockResolvedValue(3);

      await expect(
        service.createScheduledMessage('tenant-1', 'user-1', {
          conversationId: 'conv-1',
          text: 'Hello',
          scheduledAt: new Date(Date.now() + 60000).toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should successfully create scheduled message when valid', async () => {
      const futureDate = new Date(Date.now() + 3600000);
      mockPrisma.conversation.findFirst.mockResolvedValue({ id: 'conv-1' });
      mockPrisma.scheduledMessage.count.mockResolvedValue(2);
      mockPrisma.scheduledMessage.create.mockResolvedValue({
        id: 'sm-1',
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        userId: 'user-1',
        text: 'Hello world',
        mediaUrl: null,
        scheduledAt: futureDate,
        repeatType: 'ONCE',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await service.createScheduledMessage('tenant-1', 'user-1', {
        conversationId: 'conv-1',
        text: 'Hello world',
        scheduledAt: futureDate.toISOString(),
      });

      expect(res.id).toBe('sm-1');
      expect(mockPrisma.scheduledMessage.create).toHaveBeenCalled();
    });
  });

  describe('getScheduledMessagesByConversation', () => {
    it('should return list of pending scheduled messages', async () => {
      const mockList = [{ id: 'sm-1', conversationId: 'conv-1', status: 'PENDING' }];
      mockPrisma.scheduledMessage.findMany.mockResolvedValue(mockList);

      const res = await service.getScheduledMessagesByConversation('tenant-1', 'conv-1');
      expect(res).toEqual(mockList);
      expect(mockPrisma.scheduledMessage.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', conversationId: 'conv-1', status: 'PENDING' },
        orderBy: { scheduledAt: 'asc' },
      });
    });
  });

  describe('updateScheduledMessage', () => {
    it('should throw NotFoundException if scheduled message is not found', async () => {
      mockPrisma.scheduledMessage.findFirst.mockResolvedValue(null);

      await expect(
        service.updateScheduledMessage('tenant-1', 'sm-1', { text: 'New Text' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update scheduled message successfully', async () => {
      const futureDate = new Date(Date.now() + 7200000);
      mockPrisma.scheduledMessage.findFirst.mockResolvedValue({
        id: 'sm-1',
        tenantId: 'tenant-1',
        status: 'PENDING',
        text: 'Old Text',
        mediaUrl: null,
        scheduledAt: new Date(),
        repeatType: 'ONCE',
      });
      mockPrisma.scheduledMessage.update.mockResolvedValue({
        id: 'sm-1',
        text: 'New Text',
        scheduledAt: futureDate,
      });

      const res = await service.updateScheduledMessage('tenant-1', 'sm-1', {
        text: 'New Text',
        scheduledAt: futureDate.toISOString(),
      });

      expect(res.text).toBe('New Text');
      expect(mockPrisma.scheduledMessage.update).toHaveBeenCalled();
    });
  });

  describe('deleteScheduledMessage', () => {
    it('should delete scheduled message', async () => {
      mockPrisma.scheduledMessage.findFirst.mockResolvedValue({ id: 'sm-1' });
      mockPrisma.scheduledMessage.delete.mockResolvedValue({ id: 'sm-1' });

      const res = await service.deleteScheduledMessage('tenant-1', 'sm-1');
      expect(res).toEqual({ success: true });
    });
  });

  describe('processDueMessages', () => {
    it('should send due messages and update status to SENT for ONCE messages', async () => {
      const dueMsg = {
        id: 'sm-due',
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        text: 'Due text',
        mediaUrl: null,
        scheduledAt: new Date(Date.now() - 1000),
        repeatType: 'ONCE',
        status: 'PENDING',
      };
      mockPrisma.scheduledMessage.findMany.mockResolvedValue([dueMsg]);
      mockInboxService.sendMessage.mockResolvedValue({ id: 'msg-sent' });
      mockPrisma.scheduledMessage.update.mockResolvedValue({ ...dueMsg, status: 'SENT' });

      const count = await service.processDueMessages();
      expect(count).toBe(1);
      expect(mockInboxService.sendMessage).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-1',
        content: 'Due text',
        mediaUrl: undefined,
      });
      expect(mockPrisma.scheduledMessage.update).toHaveBeenCalled();
      expect(mockInboxGateway.emitScheduledMessageSent).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-1',
        scheduledMessageId: 'sm-due',
      });
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { TicketService } from './ticket.service';
import { PrismaService } from '../../infra/prisma.service';
import { InboxGateway } from '../inbox/inbox.gateway';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('TicketService', () => {
  let service: TicketService;
  let prisma: any;
  let inboxGateway: any;

  beforeEach(async () => {
    prisma = {
      supportTicket: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      ticketReply: {
        create: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      tenant: {
        findUnique: jest.fn(),
      },
    };

    inboxGateway = {
      emitTicketCreated: jest.fn(),
      emitTicketReply: jest.fn(),
      emitTicketStatusChanged: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketService,
        { provide: PrismaService, useValue: prisma },
        { provide: InboxGateway, useValue: inboxGateway },
      ],
    }).compile();

    service = module.get<TicketService>(TicketService);
  });

  describe('createTicket', () => {
    it('should create a support ticket and emit socket event', async () => {
      const mockTicket = {
        id: 't-1',
        tenantId: 'tenant-1',
        userId: 'user-1',
        subject: 'Cần hỗ trợ thanh toán',
        description: 'Tôi đã chuyển khoản nhưng chưa kích hoạt gói',
        category: 'billing',
        priority: 'high',
        status: 'open',
      };

      prisma.supportTicket.create.mockResolvedValue(mockTicket);
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', displayName: 'Anh A' });
      prisma.tenant.findUnique.mockResolvedValue({ id: 'tenant-1', name: 'Shop A' });

      const result = await service.createTicket('user-1', 'tenant-1', {
        subject: 'Cần hỗ trợ thanh toán',
        description: 'Tôi đã chuyển khoản nhưng chưa kích hoạt gói',
        category: 'billing',
        priority: 'high',
      });

      expect(result.id).toBe('t-1');
      expect(prisma.supportTicket.create).toHaveBeenCalled();
      expect(inboxGateway.emitTicketCreated).toHaveBeenCalled();
    });
  });

  describe('replyTicket', () => {
    it('should throw BadRequestException if ticket is closed (24h rule)', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        tenantId: 'tenant-1',
        status: 'closed',
        closedAt: new Date(Date.now() - 3600000), // closed 1 hour ago
      });

      await expect(
        service.replyTicket('t-1', 'user-1', 'tenant-1', 'Tôi muốn mở lại'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ForbiddenException if user belongs to different tenant', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        tenantId: 'tenant-2',
        status: 'open',
      });

      await expect(
        service.replyTicket('t-1', 'user-1', 'tenant-1', 'Hello'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should add reply and emit ticket_reply event', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        tenantId: 'tenant-1',
        status: 'open',
      });
      prisma.ticketReply.create.mockResolvedValue({
        id: 'r-2',
        ticketId: 't-1',
        content: 'Cảm ơn admin đã hỗ trợ',
        authorId: 'user-1',
      });
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', displayName: 'Anh A' });

      const reply = await service.replyTicket('t-1', 'user-1', 'tenant-1', 'Cảm ơn admin đã hỗ trợ');
      expect(reply.id).toBe('r-2');
      expect(inboxGateway.emitTicketReply).toHaveBeenCalledWith(
        't-1',
        expect.anything(),
        undefined,
        'tenant-1',
      );
    });
  });

  describe('closeTicket', () => {
    it('should set ticket status to closed with closedAt timestamp', async () => {
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't-1',
        tenantId: 'tenant-1',
        userId: 'user-1',
        status: 'in_progress',
      });
      prisma.supportTicket.update.mockResolvedValue({
        id: 't-1',
        status: 'closed',
        closedAt: new Date(),
      });

      const result = await service.closeTicket('t-1', 'tenant-1');
      expect(result.status).toBe('closed');
      expect(prisma.supportTicket.update).toHaveBeenCalledWith({
        where: { id: 't-1' },
        data: expect.objectContaining({ status: 'closed' }),
      });
      expect(inboxGateway.emitTicketStatusChanged).toHaveBeenCalled();
    });
  });
});

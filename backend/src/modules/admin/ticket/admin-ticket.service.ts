import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

@Injectable()
export class AdminTicketService {
  private readonly logger = new Logger(AdminTicketService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  async listTickets(page = 1, limit = 20, status?: string, priority?: string) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (status) where.status = status;
    if (priority) where.priority = priority;

    const [items, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          _count: { select: { replies: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    // Attach tenant names
    const tenantIds = [...new Set(items.map((t) => t.tenantId))];
    const tenants = await this.prisma.tenant.findMany({
      where: { id: { in: tenantIds } },
      select: { id: true, name: true },
    });
    const tenantMap = new Map(tenants.map((t) => [t.id, t.name]));

    return {
      items: items.map((item) => ({
        ...item,
        tenantName: tenantMap.get(item.tenantId) || 'Không xác định',
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getTicketDetail(id: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      include: {
        replies: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${id}`);
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: ticket.tenantId },
      select: { id: true, name: true, slug: true },
    });

    return {
      ...ticket,
      tenant,
    };
  }

  async replyTicket(
    ticketId: string,
    content: string,
    isInternal = false,
    adminId: string,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${ticketId}`);
    }

    const reply = await this.prisma.ticketReply.create({
      data: {
        ticketId,
        authorId: adminId,
        authorType: 'admin',
        content,
        isInternal,
      },
    });

    // Update status to in_progress if open
    if (ticket.status === 'open') {
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: 'in_progress', assignedTo: adminId },
      });
    }

    return reply;
  }

  async updateTicketStatus(
    id: string,
    status: string,
    adminId: string,
    adminEmail?: string,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${id}`);
    }

    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: {
        status,
        ...(status === 'resolved' ? { resolvedAt: new Date() } : {}),
        ...(status === 'closed' ? { closedAt: new Date() } : {}),
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_TICKET_STATUS',
      entityType: 'support_ticket',
      entityId: id,
      oldValue: { status: ticket.status },
      newValue: { status },
    });

    return updated;
  }
}

import {
  Injectable,
  NotFoundException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

@Injectable()
export class AdminTicketService {
  private readonly logger = new Logger(AdminTicketService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  async listTickets(page = 1, limit = 20, status?: string, priority?: string) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (status && status !== 'all') where.status = status;
    if (priority && priority !== 'all') where.priority = priority;

    const [items, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          _count: { select: { replies: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    // Attach tenant names & creator info
    const tenantIds = [...new Set(items.map((t) => t.tenantId))];
    const userIds = [...new Set(items.map((t) => t.userId))];

    const [tenants, users] = await Promise.all([
      this.prisma.tenant.findMany({
        where: { id: { in: tenantIds } },
        select: { id: true, name: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, displayName: true, email: true, avatarUrl: true },
      }),
    ]);

    const tenantMap = new Map(tenants.map((t) => [t.id, t.name]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    return {
      items: items.map((item) => ({
        ...item,
        tenantName: tenantMap.get(item.tenantId) || 'Không xác định',
        creator: userMap.get(item.userId) || { displayName: 'Người dùng', email: null },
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

    // Batch query authors of replies
    const authorIds = [...new Set([ticket.userId, ...ticket.replies.map((r) => r.authorId)])];
    const users = await this.prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, displayName: true, email: true, avatarUrl: true, role: { select: { name: true } } },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const enrichedReplies = ticket.replies.map((r) => {
      const author = userMap.get(r.authorId);
      return {
        ...r,
        author: author
          ? {
              name: author.displayName || author.email,
              email: author.email,
              avatarUrl: author.avatarUrl,
              role: author.role?.name,
            }
          : {
              name: r.authorType === 'admin' ? 'Quản trị viên' : 'Khách hàng',
              email: null,
              avatarUrl: null,
            },
      };
    });

    const creator = userMap.get(ticket.userId);

    return {
      ...ticket,
      tenant,
      creator: creator || { displayName: 'Khách hàng', email: null },
      replies: enrichedReplies,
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
        content: content.trim(),
        isInternal,
      },
    });

    // Update status to in_progress if open
    let newStatus = ticket.status;
    if (ticket.status === 'open') {
      newStatus = 'in_progress';
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: 'in_progress', assignedTo: adminId },
      });
    } else {
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { updatedAt: new Date() },
      });
    }

    // Lấy thông tin admin
    const adminUser = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, displayName: true, email: true, avatarUrl: true },
    });

    const replyPayload = {
      ...reply,
      author: {
        name: adminUser?.displayName || adminUser?.email || 'Quản trị viên',
        email: adminUser?.email,
        avatarUrl: adminUser?.avatarUrl,
      },
    };

    // Nếu không phải internal note, phát socket cho ticket room và user tenant
    if (!isInternal) {
      this.inboxGateway.emitTicketReply(ticketId, replyPayload, ticket.userId, ticket.tenantId);
      if (newStatus !== ticket.status) {
        this.inboxGateway.emitTicketStatusChanged(
          ticketId,
          { status: newStatus },
          ticket.userId,
          ticket.tenantId,
        );
      }
    }

    return replyPayload;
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

    // Phát socket cho client và phòng ticket
    this.inboxGateway.emitTicketStatusChanged(
      id,
      { status, resolvedAt: updated.resolvedAt, closedAt: updated.closedAt },
      ticket.userId,
      ticket.tenantId,
    );

    return updated;
  }
}

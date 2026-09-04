import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { InboxGateway } from '../inbox/inbox.gateway';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { QueryTicketDto } from './dto/query-ticket.dto';

@Injectable()
export class TicketService {
  private readonly logger = new Logger(TicketService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  /**
   * Tạo ticket hỗ trợ mới
   */
  async createTicket(userId: string, tenantId: string, dto: CreateTicketDto) {
    this.logger.log(`Tạo ticket mới: user=${userId}, tenant=${tenantId}, subject="${dto.subject}"`);

    const ticket = await this.prisma.supportTicket.create({
      data: {
        tenantId,
        userId,
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        category: dto.category || 'general',
        priority: dto.priority || 'medium',
        status: 'open',
      },
    });

    // Lấy thông tin người tạo để emit cho SuperAdmin
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, displayName: true, email: true, avatarUrl: true },
    });

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, slug: true },
    });

    const ticketData = {
      ...ticket,
      user,
      tenant,
      replies: [],
    };

    // Báo cho SuperAdmin qua Socket
    this.inboxGateway.emitTicketCreated(ticketData);

    return ticketData;
  }

  /**
   * Danh sách ticket của doanh nghiệp (tenant)
   */
  async listTickets(tenantId: string, query: QueryTicketDto) {
    const page = Math.max(1, parseInt(query.page || '1', 10));
    const limit = Math.max(1, Math.min(50, parseInt(query.limit || '20', 10)));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      tenantId,
    };

    if (query.status && query.status !== 'all') {
      where.status = query.status;
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.search && query.search.trim()) {
      where.OR = [
        { subject: { contains: query.search.trim(), mode: 'insensitive' } },
        { description: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          _count: { select: { replies: true } },
          replies: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            where: { isInternal: false },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        lastReply: item.replies[0] || null,
        repliesCount: item._count.replies,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Xem chi tiết ticket và lịch sử tin nhắn
   */
  async getTicketDetail(ticketId: string, tenantId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        replies: {
          where: { isInternal: false }, // Tuyệt đối không để lộ ghi chú nội bộ của admin
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${ticketId}`);
    }

    if (ticket.tenantId !== tenantId) {
      throw new ForbiddenException('Bạn không có quyền truy cập ticket hỗ trợ của doanh nghiệp khác');
    }

    // Batch query lấy thông tin tác giả các tin nhắn (tránh N+1)
    const authorIds = [...new Set([ticket.userId, ...ticket.replies.map((r) => r.authorId)])];
    const authors = await this.prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, displayName: true, email: true, avatarUrl: true },
    });
    const authorMap = new Map(authors.map((u) => [u.id, u]));

    const enrichedReplies = ticket.replies.map((reply) => {
      const author = authorMap.get(reply.authorId);
      return {
        ...reply,
        author: author
          ? {
              name: author.displayName || author.email,
              email: author.email,
              avatarUrl: author.avatarUrl,
            }
          : {
              name: reply.authorType === 'admin' ? 'Bộ phận Hỗ trợ ViChat' : 'Người dùng',
              email: null,
              avatarUrl: null,
            },
      };
    });

    const creator = authorMap.get(ticket.userId);

    return {
      ...ticket,
      creator: creator || { name: 'Người dùng', email: null },
      replies: enrichedReplies,
    };
  }

  /**
   * Phản hồi tin nhắn vào ticket
   */
  async replyTicket(ticketId: string, userId: string, tenantId: string, content: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${ticketId}`);
    }

    if (ticket.tenantId !== tenantId) {
      throw new ForbiddenException('Bạn không có quyền phản hồi ticket này');
    }

    // Quy tắc: 1 ticket đã đóng trong 24h thì không được mở lại nữa
    if (ticket.status === 'closed') {
      throw new BadRequestException(
        'Ticket này đã đóng trong vòng 24h và không thể mở lại hoặc gửi thêm tin nhắn. Vui lòng tạo ticket mới nếu cần hỗ trợ.',
      );
    }

    const reply = await this.prisma.ticketReply.create({
      data: {
        ticketId,
        authorId: userId,
        authorType: 'user',
        content: content.trim(),
        isInternal: false,
      },
    });

    // Nếu ticket trước đó đã là 'resolved', chuyển về 'in_progress' để admin biết có phản hồi mới
    let newStatus = ticket.status;
    if (ticket.status === 'resolved') {
      newStatus = 'in_progress';
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: 'in_progress' },
      });
    } else {
      // Touch updatedAt
      await this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: { updatedAt: new Date() },
      });
    }

    // Lấy thông tin author để kèm theo payload socket
    const author = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, displayName: true, email: true, avatarUrl: true },
    });

    const replyPayload = {
      ...reply,
      author: {
        name: author?.displayName || author?.email || 'Người dùng',
        email: author?.email || null,
        avatarUrl: author?.avatarUrl || null,
      },
    };

    // Phát sự kiện realtime qua Socket
    this.inboxGateway.emitTicketReply(ticketId, replyPayload, undefined, tenantId);

    if (newStatus !== ticket.status) {
      this.inboxGateway.emitTicketStatusChanged(ticketId, { status: newStatus }, undefined, tenantId);
    }

    return replyPayload;
  }

  /**
   * Đóng ticket hỗ trợ từ phía người dùng
   */
  async closeTicket(ticketId: string, tenantId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException(`Không tìm thấy ticket hỗ trợ với ID: ${ticketId}`);
    }

    if (ticket.tenantId !== tenantId) {
      throw new ForbiddenException('Bạn không có quyền thao tác trên ticket này');
    }

    if (ticket.status === 'closed') {
      return ticket;
    }

    const closedAt = new Date();
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: 'closed',
        closedAt,
      },
    });

    this.inboxGateway.emitTicketStatusChanged(
      ticketId,
      { status: 'closed', closedAt },
      ticket.userId,
      tenantId,
    );

    return updated;
  }
}

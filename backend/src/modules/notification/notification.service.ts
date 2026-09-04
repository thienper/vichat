import { Inject, Injectable, forwardRef, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { InboxGateway } from '../inbox/inbox.gateway';

export interface NotificationItem {
  id: string;
  title: string;
  content: string;
  type: 'ticket' | 'campaign' | 'message' | 'system' | 'assignment';
  linkUrl: string | null;
  createdAt: Date;
  meta?: Record<string, unknown>;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  /**
   * Báo cho 1 nhân viên rằng họ vừa được giao 1 cuộc hội thoại
   */
  notifyConversationAssigned(
    tenantId: string,
    toUserId: string,
    payload: { conversationId: string; assignedBy: string; assignedByRole?: string; reason?: string | null },
  ): void {
    this.inboxGateway.emitToUser(toUserId, 'conversation_assigned', {
      tenantId,
      conversationId: payload.conversationId,
      assignedBy: payload.assignedBy,
      assignedByRole: payload.assignedByRole ?? null,
      reason: payload.reason ?? null,
    });
  }

  /**
   * Lấy tổng hợp danh sách thông báo (Notification Feed) cho người dùng trong tenant:
   * 1. Phản hồi ticket từ SuperAdmin
   * 2. Tin nhắn mới chưa đọc từ khách hàng (Inbox)
   * 3. Trạng thái chiến dịch gửi tin (Broadcast)
   * 4. Thông báo hệ thống toàn sàn hoặc theo tenant
   */
  async getNotificationFeed(tenantId: string, userId: string): Promise<NotificationItem[]> {
    const now = new Date();

    const [systemNotifs, ticketReplies, campaigns, unreadConversations] = await Promise.all([
      // 1. Thông báo hệ thống từ SuperAdmin
      this.prisma.systemNotification.findMany({
        where: {
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),

      // 2. Phản hồi ticket từ SuperAdmin
      this.prisma.ticketReply.findMany({
        where: {
          authorType: 'admin',
          isInternal: false,
          ticket: { tenantId },
        },
        include: {
          ticket: {
            select: { id: true, subject: true, status: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),

      // 3. Trạng thái chiến dịch gửi tin hàng loạt
      this.prisma.broadcastCampaign.findMany({
        where: {
          tenantId,
          status: { in: ['completed', 'running', 'scheduled'] },
        },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),

      // 4. Hội thoại có tin nhắn mới chưa đọc
      this.prisma.conversation.findMany({
        where: {
          tenantId,
          isDeleted: false,
          unreadCount: { gt: 0 },
        },
        include: {
          customer: {
            select: { id: true, name: true },
          },
        },
        orderBy: { lastMessageAt: 'desc' },
        take: 10,
      }),
    ]);

    const feed: NotificationItem[] = [];

    // Filter & Format System Notifications
    for (const n of systemNotifs) {
      if (n.targetType === 'all') {
        feed.push({
          id: `sys-${n.id}`,
          title: n.title,
          content: n.content,
          type: 'system',
          linkUrl: n.linkUrl || null,
          createdAt: n.createdAt,
          meta: { displayType: n.displayType },
        });
      } else if (n.targetType === 'specific_tenants') {
        const filter = n.targetFilter as { tenantIds?: string[] } | null;
        if (filter?.tenantIds?.includes(tenantId)) {
          feed.push({
            id: `sys-${n.id}`,
            title: n.title,
            content: n.content,
            type: 'system',
            linkUrl: n.linkUrl || null,
            createdAt: n.createdAt,
            meta: { displayType: n.displayType },
          });
        }
      }
    }

    // Format Ticket Replies
    for (const r of ticketReplies) {
      feed.push({
        id: `tck-${r.id}`,
        title: `Phản hồi hỗ trợ: ${r.ticket.subject}`,
        content: r.content.length > 90 ? r.content.slice(0, 90) + '...' : r.content,
        type: 'ticket',
        linkUrl: `/dashboard/tickets?id=${r.ticket.id}`,
        createdAt: r.createdAt,
        meta: { ticketId: r.ticket.id, status: r.ticket.status },
      });
    }

    // Format Campaigns
    for (const c of campaigns) {
      let statusText = 'Đang gửi';
      if (c.status === 'completed') statusText = 'Đã hoàn tất';
      if (c.status === 'scheduled') statusText = 'Đã lên lịch';

      feed.push({
        id: `camp-${c.id}`,
        title: `Chiến dịch: ${c.name}`,
        content: `${statusText} • Đã gửi: ${c.sentCount}/${c.totalRecipients} người nhận`,
        type: 'campaign',
        linkUrl: `/dashboard/broadcast`,
        createdAt: c.updatedAt,
        meta: { campaignId: c.id, status: c.status },
      });
    }

    // Format Unread Messages / Conversations
    for (const conv of unreadConversations) {
      const customerName = conv.customer?.name || conv.title || 'Khách hàng';
      feed.push({
        id: `conv-${conv.id}`,
        title: `Tin nhắn mới từ ${customerName}`,
        content: conv.lastMessageText || `${conv.unreadCount} tin nhắn mới chưa đọc`,
        type: 'message',
        linkUrl: `/dashboard/inbox?conversationId=${conv.id}`,
        createdAt: conv.lastMessageAt || conv.updatedAt,
        meta: { conversationId: conv.id, unreadCount: conv.unreadCount },
      });
    }

    // Sắp xếp thời gian mới nhất lên đầu
    feed.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return feed.slice(0, 25);
  }
}

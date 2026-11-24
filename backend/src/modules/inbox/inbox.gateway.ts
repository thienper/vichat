import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infra/prisma.service';

/**
 * WebSocket Gateway cho Inbox — push realtime tin nhắn mới & cập nhật hội thoại.
 * Namespace: /inbox
 * Auth: JWT Bearer token qua `auth.token` (Socket.IO) hoặc Authorization header.
 *       KHÔNG chấp nhận token trong query string (P0: leak qua nginx log / Referer).
 * Room: Mỗi client join vào room `tenant:{tenantId}` sau khi xác thực, và
 *       room `user:{userId}` để nhận thông báo riêng (vd giao việc) không cần
 *       broadcast toàn tenant rồi lọc phía client.
 *
 * CORS: Whitelist origins từ ALLOWED_ORIGINS env (comma-separated). P0: trước đây
 *       `origin: true` cho phép bất kỳ website nào mở WS tới /inbox → token dump.
 */
const defaultOrigins = ['http://localhost:3000', 'http://localhost:3002'];
const allowedOrigins = [
  ...defaultOrigins,
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
];

@WebSocketGateway({
  namespace: '/inbox',
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Cho phép request không có Origin (server-to-server, internal health check)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  },
})
export class InboxGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(InboxGateway.name);

  @WebSocketServer()
  server!: Server;

  private readonly jwtSecret: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    // P0 Security: Fail-fast nếu JWT_SECRET chưa cấu hình. Trước đây dùng secret
    // hardcoded làm fallback → bất kỳ ai đọc repo đều có thể forge token hợp lệ.
    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error(
        'JWT_SECRET is required but not set. Set it in environment variables before starting the server.',
      );
    }
    this.jwtSecret = secret;
  }

  /**
   * Xác thực JWT khi client kết nối, join vào room tenant
   */
  async handleConnection(client: Socket): Promise<void> {
    try {
      // P0 Security: Chỉ chấp nhận token từ `auth.token` hoặc Authorization header.
      // KHÔNG đọc từ query string (leak qua nginx log / browser referer).
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`WS client ${client.id} kết nối không có token, ngắt kết nối.`);
        client.disconnect(true);
        return;
      }

      const decoded = jwt.verify(token, this.jwtSecret) as {
        sub: string;
        tenantId?: string;
        email?: string;
        role?: string;
      };

      const tenantId = decoded.tenantId;
      if (!tenantId && decoded.role !== 'superadmin') {
        this.logger.warn(`WS client ${client.id} token thiếu tenantId, ngắt kết nối.`);
        client.disconnect(true);
        return;
      }

      // Kiểm tra trạng thái hoạt động của tài khoản trong cơ sở dữ liệu
      if (decoded.sub) {
        const user = await this.prisma.user.findUnique({
          where: { id: decoded.sub },
          select: {
            isActive: true,
            tenant: { select: { isActive: true } },
          },
        });

        if (!user || !user.isActive || (user.tenant && !user.tenant.isActive)) {
          this.logger.warn(`WS client ${client.id} user ${decoded.sub} đã bị khóa hoặc doanh nghiệp bị ngừng, ngắt kết nối.`);
          client.emit('account_blocked', {
            message: 'Tài khoản của bạn đã bị khóa hoặc doanh nghiệp tạm ngưng hoạt động.',
          });
          client.disconnect(true);
          return;
        }
      }

      if (tenantId) {
        // Gắn tenantId vào client data và join room
        (client as any).tenantId = tenantId;
        client.join(`tenant:${tenantId}`);
      }

      // Join thêm room riêng theo user để nhận thông báo cá nhân (vd giao việc, ticket reply)
      if (decoded.sub) {
        (client as any).userId = decoded.sub;
        client.join(`user:${decoded.sub}`);
      }

      // Nếu là SuperAdmin, join room admin
      if (decoded.role === 'superadmin') {
        (client as any).isAdmin = true;
        client.join('admins');
        this.logger.log(`WS SuperAdmin client ${client.id} joined admins room`);
      }

      this.logger.log(`WS client ${client.id} đã kết nối (tenant=${tenantId || 'admin'})`);
    } catch (err) {
      this.logger.warn(`WS client ${client.id} JWT không hợp lệ, ngắt kết nối.`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`WS client ${client.id} đã ngắt kết nối`);
  }

  /**
   * Phát thông báo tài khoản bị khóa và ngắt kết nối tất cả client của user
   */
  async emitUserBlocked(userId: string, reason?: string): Promise<void> {
    const room = `user:${userId}`;
    this.server?.to(room).emit('account_blocked', {
      message: reason || 'Tài khoản của bạn đã bị khóa bởi Quản trị viên.',
      timestamp: new Date().toISOString(),
    });
    try {
      const sockets = await this.server?.in(room).fetchSockets();
      if (sockets) {
        for (const socket of sockets) {
          socket.disconnect(true);
        }
      }
    } catch (err) {
      this.logger.warn(`Error disconnecting sockets for user ${userId}:`, err);
    }
    this.logger.log(`Emitted account_blocked and disconnected sockets for user ${userId}`);
  }

  /**
   * Phát thông báo doanh nghiệp bị khóa và ngắt kết nối tất cả client trong tenant
   */
  async emitTenantBlocked(tenantId: string, reason?: string): Promise<void> {
    const room = `tenant:${tenantId}`;
    this.server?.to(room).emit('account_blocked', {
      message: reason || 'Doanh nghiệp của bạn đã bị tạm khóa bởi Quản trị viên.',
      timestamp: new Date().toISOString(),
    });
    try {
      const sockets = await this.server?.in(room).fetchSockets();
      if (sockets) {
        for (const socket of sockets) {
          socket.disconnect(true);
        }
      }
    } catch (err) {
      this.logger.warn(`Error disconnecting sockets for tenant ${tenantId}:`, err);
    }
    this.logger.log(`Emitted account_blocked and disconnected sockets for tenant ${tenantId}`);
  }

  // ───────────────────────── Client-to-Server Events ─────────────────────────

  @SubscribeMessage('join_ticket')
  handleJoinTicket(client: Socket, data: { ticketId: string }): void {
    if (data?.ticketId) {
      client.join(`ticket:${data.ticketId}`);
      this.logger.log(`Client ${client.id} joined ticket:${data.ticketId}`);
    }
  }

  @SubscribeMessage('leave_ticket')
  handleLeaveTicket(client: Socket, data: { ticketId: string }): void {
    if (data?.ticketId) {
      client.leave(`ticket:${data.ticketId}`);
      this.logger.log(`Client ${client.id} left ticket:${data.ticketId}`);
    }
  }

  // ───────────────────────── Public API cho InboxService ─────────────────────────

  /**
   * Phát sự kiện tin nhắn mới tới tất cả client trong tenant
   */
  emitNewMessage(tenantId: string, message: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('new_message', message);
  }

  /**
   * Phát sự kiện cập nhật hội thoại (lastMessage, unreadCount, v.v.)
   */
  emitConversationUpdated(tenantId: string, conversation: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('conversation_updated', conversation);
  }

  /**
   * Phát sự kiện khi tin nhắn hẹn giờ đã được gửi (để frontend refresh banner)
   */
  emitScheduledMessageSent(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('scheduled_message_sent', data);
  }

  /**
   * Phát sự kiện cập nhật tin nhắn (pin, revoke, react)
   */
  emitMessageUpdated(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('message_updated', data);
  }

  /**
   * Phát sự kiện bản dịch tin nhắn được cập nhật (COMPLETED, PROCESSING, FAILED)
   */
  emitMessageTranslationUpdated(
    tenantId: string,
    data: {
      conversationId: string;
      messageId: string;
      translation: {
        id?: string;
        targetLanguage: string;
        detectedSourceLanguage?: string | null;
        translatedContent?: string | null;
        status: string;
        errorCode?: string | null;
      };
    },
  ): void {
    this.server.to(`tenant:${tenantId}`).emit('message_translation_updated', data);
  }

  /**
   * Phát sự kiện status update khi outbound message đổi trạng thái
   * (pending → sent → delivered → read, hoặc → failed). Frontend subscribe để
   * update icon trên message bubble (clock → check → double-check xám →
   * double-check xanh).
   *
   * Nguồn emit:
   * - 'sent' / 'failed': OutboundProcessor sau khi platform API ack (success path)
   *   hoặc retry exhausted (failure path).
   * - 'delivered': Zalo/FB/IG webhook handler khi nhận delivery receipt
   *   (delivered_messages qua zca-js; messaging[].delivery.mids qua FB Graph) →
   *   map remoteId → messageId rồi emit.
   * - 'read': Zalo (seen_messages), Telegram (UpdateReadHistoryOutbox /
   *   UpdateReadChannelOutbox).
   *
   * Room: tenant:{tenantId} (giống new_message — mọi staff cùng tenant đều cần).
   */
  emitMessageStatus(
    tenantId: string,
    data: {
      messageId: string;
      conversationId: string;
      status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
      error?: string;
    },
  ): void {
    this.server.to(`tenant:${tenantId}`).emit('message_status', data);
  }

  /**
   * Phát sự kiện xóa tin nhắn
   */
  emitMessageDeleted(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('message_deleted', data);
  }

  /**
   * Phát sự kiện riêng tới 1 user cụ thể (mọi tab/thiết bị đang đăng nhập của
   * họ) — dùng cho thông báo cá nhân như "bạn vừa được giao 1 hội thoại".
   */
  emitToUser(userId: string, event: string, data: Record<string, unknown>): void {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  /**
   * Giao việc: hội thoại mới không ai đủ điều kiện tự động nhận (offline hết /
   * đầy tải hết / kênh chưa cấp quyền ai) — cảnh báo cho cả tenant, FE chỉ hiện
   * cho orgadmin/manager vì chỉ họ mới gán tay được.
   */
  emitUnassignedAlert(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('unassigned_alert', data);
  }

  /**
   * Phát sự kiện cập nhật ngôn ngữ khách hàng (auto-detected từ tin nhắn inbound).
   * FE lắng nghe để cập nhật nhãn ngôn ngữ realtime trên UI inbox.
   */
  emitCustomerLanguageUpdated(
    tenantId: string,
    data: {
      customerId: string;
      autoDetectedLanguage: string;
      preferredLanguage: string | null;
      languageSource: string;
      languageConfidence: number | null;
    },
  ): void {
    this.server.to(`tenant:${tenantId}`).emit('customer_language_updated', data);
  }

  /**
   * Phát sự kiện gợi ý câu trả lời AI (L1) hoặc thông báo AI Handover
   */
  emitAiSuggestion(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('ai_suggestion', data);
  }

  /**
   * Phát cảnh báo realtime khi AI bàn giao hội thoại sang nhân viên thật xử lý
   */
  emitAiHandover(
    tenantId: string,
    data: {
      conversationId: string;
      customerName: string;
      assignedUserId: string | null;
      reason: string;
      customerMessage: string;
      aiReply: string;
      createdAt: string;
    },
  ): void {
    this.server.to(`tenant:${tenantId}`).emit('ai_handover', data);
  }

  /**
   * Phát sự kiện đang nhập tin nhắn (Typing Indicator)
   */
  emitTyping(tenantId: string, data: { conversationId: string; isTyping: boolean; sender?: string }): void {
    this.server.to(`tenant:${tenantId}`).emit('conversation_typing', data);
  }

  // ───────────────────────── Public API cho Support Ticket & Notifications ─────────────────────────

  /**
   * Phát sự kiện tin nhắn phản hồi ticket tới phòng ticket và user/admin
   */
  emitTicketReply(
    ticketId: string,
    reply: Record<string, unknown>,
    targetUserId?: string,
    targetTenantId?: string,
  ): void {
    // Gửi trực tiếp vào room ticket
    this.server.to(`ticket:${ticketId}`).emit('ticket_reply', reply);

    // Gửi thông báo cho user sở hữu ticket
    if (targetUserId) {
      this.server.to(`user:${targetUserId}`).emit('ticket_reply_notification', {
        ticketId,
        reply,
      });
    }

    // Gửi thông báo cho toàn tenant nếu có
    if (targetTenantId) {
      this.server.to(`tenant:${targetTenantId}`).emit('ticket_activity', {
        ticketId,
        type: 'reply',
      });
    }

    // Gửi tới phòng quản trị viên SuperAdmin
    this.server.to('admins').emit('admin_ticket_reply', { ticketId, reply });
  }

  /**
   * Phát sự kiện thay đổi trạng thái ticket
   */
  emitTicketStatusChanged(
    ticketId: string,
    statusData: Record<string, unknown>,
    targetUserId?: string,
    targetTenantId?: string,
  ): void {
    this.server.to(`ticket:${ticketId}`).emit('ticket_status_changed', statusData);
    if (targetUserId) {
      this.server.to(`user:${targetUserId}`).emit('ticket_status_notification', statusData);
    }
    if (targetTenantId) {
      this.server.to(`tenant:${targetTenantId}`).emit('ticket_activity', {
        ticketId,
        type: 'status_changed',
        ...statusData,
      });
    }
    this.server.to('admins').emit('admin_ticket_status', { ticketId, ...statusData });
  }

  /**
   * Phát thông báo có ticket mới tới SuperAdmin
   */
  emitTicketCreated(ticket: Record<string, unknown>): void {
    this.server.to('admins').emit('admin_ticket_created', ticket);
  }

  /**
   * Phát thông báo hệ thống
   */
  emitSystemNotification(notification: Record<string, unknown>, targetTenantId?: string): void {
    if (targetTenantId && targetTenantId !== 'all') {
      this.server.to(`tenant:${targetTenantId}`).emit('system_notification', notification);
    } else {
      this.server.emit('system_notification', notification);
    }
  }
}


import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';
import { ConfigService } from '@nestjs/config';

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
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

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

  constructor(private readonly configService: ConfigService) {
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
  handleConnection(client: Socket): void {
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
        tenantId: string;
        email?: string;
      };

      const tenantId = decoded.tenantId;
      if (!tenantId) {
        this.logger.warn(`WS client ${client.id} token thiếu tenantId, ngắt kết nối.`);
        client.disconnect(true);
        return;
      }

      // Gắn tenantId vào client data và join room
      (client as any).tenantId = tenantId;
      client.join(`tenant:${tenantId}`);

      // Join thêm room riêng theo user để nhận thông báo cá nhân (vd giao việc)
      // mà không phải broadcast toàn tenant rồi để frontend tự lọc.
      if (decoded.sub) {
        (client as any).userId = decoded.sub;
        client.join(`user:${decoded.sub}`);
      }

      this.logger.log(`WS client ${client.id} đã kết nối (tenant=${tenantId})`);
    } catch (err) {
      this.logger.warn(`WS client ${client.id} JWT không hợp lệ, ngắt kết nối.`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`WS client ${client.id} đã ngắt kết nối`);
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
   * P1 (Giao việc): hội thoại mới không ai đủ điều kiện tự động nhận (offline
   * hết / đầy tải hết / kênh chưa cấp quyền ai) — cảnh báo cho cả tenant, FE
   * chỉ hiện cho orgadmin/manager vì chỉ họ mới gán tay được.
   */
  emitUnassignedAlert(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('unassigned_alert', data);
  }

  /**
   * Phát sự kiện gợi ý câu trả lời AI (L1) hoặc thông báo AI Handover
   */
  emitAiSuggestion(tenantId: string, data: Record<string, unknown>): void {
    this.server.to(`tenant:${tenantId}`).emit('ai_suggestion', data);
  }

  /**
   * Phát sự kiện đang nhập tin nhắn (Typing Indicator)
   */
  emitTyping(tenantId: string, data: { conversationId: string; isTyping: boolean; sender?: string }): void {
    this.server.to(`tenant:${tenantId}`).emit('conversation_typing', data);
  }
}


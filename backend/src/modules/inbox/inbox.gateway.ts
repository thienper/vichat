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
 * Auth: JWT Bearer token qua query param hoặc auth header.
 * Room: Mỗi client join vào room `tenant:{tenantId}` sau khi xác thực.
 */
@WebSocketGateway({
  namespace: '/inbox',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class InboxGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(InboxGateway.name);

  @WebSocketServer()
  server!: Server;

  private readonly jwtSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.jwtSecret = this.configService.get<string>(
      'JWT_SECRET',
      'GE9z6fGIHHhIzjfBxMz5bFvzFBtX9kmg',
    );
  }

  /**
   * Xác thực JWT khi client kết nối, join vào room tenant
   */
  handleConnection(client: Socket): void {
    try {
      const token =
        (client.handshake.query?.token as string) ||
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
}

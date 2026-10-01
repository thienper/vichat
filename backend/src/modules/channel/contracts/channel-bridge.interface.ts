import { Channel } from '@prisma/client';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from '../dto/qr-session.dto';

/**
 * Port chung cho mọi nền tảng chat (Zalo, Telegram, Facebook, ...).
 * Domain (ChannelService, InboxService) chỉ biết interface này, không biết
 * platform cụ thể nào đứng sau — chọn đúng implementation qua BridgeRegistry.
 */
export interface OutboundMessagePayload {
  content?: string;
  mediaUrl?: string;
  /** Remote message ID trên nền tảng (Zalo msgId/cliMsgId, FB mid, Telegram message.id, IG mid) của tin được reply */
  replyToRemoteId?: string;
  /** Thông tin bổ sung của tin nhắn được trích dẫn (dành cho platform như Zalo quote API) */
  replyToMessage?: {
    content?: string;
    senderUid?: string;
    ts?: number;
  };
}

/**
 * Kết quả gửi tin nhắn outbound.
 * - `success`: true nếu platform API xác nhận đã nhận (status 2xx).
 * - `remoteId`: ID phía platform của tin nhắn vừa gửi (vd FB `message_id`,
 *   Telegram `message.id`, Zalo `msgId`). Dùng cho revokeMessage và dedup.
 *   Có thể undefined nếu platform không trả về (vd: gửi thành công nhưng
 *   response shape khác) — caller xử lý gracefully.
 */
export interface SendMessageResult {
  success: boolean;
  remoteId?: string;
}

export interface ChannelBridge {
  /** Giá trị chính của Channel.platform mà adapter này phục vụ */
  readonly platform: string;
  /** Các giá trị platform lịch sử/tương đương trỏ vào cùng adapter (vd 'facebook' ~ 'fb_official') */
  readonly aliases?: string[];

  /** Bắt đầu lắng nghe tin nhắn đến cho channel (no-op với platform webhook-push như Facebook) */
  connect(channel: Channel): Promise<void>;
  /** Dừng lắng nghe / ngắt kết nối channel */
  disconnect(channelId: string): Promise<void>;
  /** Kiểm tra nhanh (in-memory, không gọi network) channel có listener đang hoạt động không */
  isActive(channelId: string): boolean;
  /** Xác thực session/token còn hiệu lực với platform (có thể gọi network) */
  validateSession(channel: Channel): Promise<boolean>;
  /**
   * Gửi tin nhắn outbound tới 1 thread/khách hàng cụ thể trên platform.
   * Trả về `{ success, remoteId }`.
   */
  sendMessage(channel: Channel, threadId: string, payload: OutboundMessagePayload): Promise<SendMessageResult>;
}

// ───────────────────────── Capability interfaces (chỉ 1 số platform hỗ trợ) ─────────────────────────

export interface QrLoginCapable {
  startQrSession(tenantId: string): Promise<InitQrSessionResponseDto>;
  getSessionStatus(sessionId: string): QrSessionStatusResponseDto;
}

export interface OAuthCapable {
  getAuthUrl(tenantId: string, displayName?: string, purpose?: string, note?: string): Promise<string>;
  handleOAuthCallback(code: string, stateStr: string): Promise<unknown>;
}

export interface UndoCapable {
  /** Thu hồi (unsend) 1 tin nhắn đã gửi trên platform. Trả về true nếu thu hồi thành công. */
  revokeMessage(channel: Channel, remoteMsgId: string, threadId: string): Promise<boolean>;
}

export interface FriendsListCapable {
  getFriends(channel: Channel): Promise<any[]>;
}

/** Backfill avatar cho customer cũ thiếu avatarUrl trong DB. Chạy ngầm sau khi listener sẵn sàng. */
export interface AvatarBackfillCapable {
  backfillAvatars(): Promise<void>;
}

/** Backfill title/avatar cho group conversation cũ có metadata placeholder (hiện chỉ Zalo cần). */
export interface GroupMetadataBackfillCapable {
  backfillGroupMetadata(): Promise<void>;
}

export function isQrLoginCapable(bridge: ChannelBridge): bridge is ChannelBridge & QrLoginCapable {
  return typeof (bridge as any).startQrSession === 'function';
}

export function isOAuthCapable(bridge: ChannelBridge): bridge is ChannelBridge & OAuthCapable {
  return typeof (bridge as any).getAuthUrl === 'function';
}

export function isUndoCapable(bridge: ChannelBridge): bridge is ChannelBridge & UndoCapable {
  return typeof (bridge as any).revokeMessage === 'function';
}

export function isFriendsListCapable(bridge: ChannelBridge): bridge is ChannelBridge & FriendsListCapable {
  return typeof (bridge as any).getFriends === 'function';
}

export function isAvatarBackfillCapable(bridge: ChannelBridge): bridge is ChannelBridge & AvatarBackfillCapable {
  return typeof (bridge as any).backfillAvatars === 'function';
}

export function isGroupMetadataBackfillCapable(bridge: ChannelBridge): bridge is ChannelBridge & GroupMetadataBackfillCapable {
  return typeof (bridge as any).backfillGroupMetadata === 'function';
}

export interface TypingCapable {
  /** Gửi hiệu ứng đang nhập tin nhắn (Typing Indicator) trực tiếp ra nền tảng chat (Zalo, FB, Telegram, v.v.) */
  sendTyping(channel: Channel, threadId: string): Promise<boolean>;
}

export function isTypingCapable(bridge: ChannelBridge): bridge is ChannelBridge & TypingCapable {
  return typeof (bridge as any).sendTyping === 'function';
}


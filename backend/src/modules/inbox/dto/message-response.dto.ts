export class MessageResponseDto {
  id: string;
  tenantId: string;
  conversationId: string;
  platform: string;
  remoteId?: string | null;
  direction: 'inbound' | 'outbound' | string;
  contentType: string;
  content?: string | null;
  mediaUrl?: string | null;
  isAiGenerated: boolean;
  senderName?: string | null;
  senderAvatar?: string | null;
  isRevoked?: boolean;
  isPinned?: boolean;
  reactions?: unknown;
  replyToId?: string | null;
  forwardedFromId?: string | null;
  metadata?: Record<string, any> | null;
  /**
   * Phase 1 (Webhook Production Architecture): trạng thái gửi outbound.
   * - 'pending' (mặc định cho outbound mới): đã ghi DB, đang chờ worker gửi.
   * - 'sent': platform API đã xác nhận thành công.
   * - 'delivered': platform xác nhận tin nhắn đã tới người nhận (Phase 2 — webhook receipt).
   * - 'read': người nhận đã đọc (Phase 2 — webhook receipt).
   * - 'failed': retry hết attempts hoặc non-retryable error.
   * - Inbound messages luôn là 'sent' (đã có sẵn từ platform).
   *
   * Phase 1.5: FE subscribe `message_status` event từ gateway → render icon
   * clock → check → double-check xám → double-check xanh. delivered/read hiện
   * chưa được emit (sẽ wire khi Phase 2 handle webhook receipts) nhưng type
   * đã sẵn để tránh cast hoặc breaking change sau này.
   */
  status?: 'pending' | 'sent' | 'delivered' | 'read' | 'failed' | string;
  error?: string | null;
  createdAt: Date | string;
}

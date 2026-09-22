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
   * Trạng thái gửi outbound.
   * - 'pending' (mặc định cho outbound mới): đã ghi DB, đang chờ worker gửi.
   * - 'sent': platform API đã xác nhận thành công.
   * - 'delivered': platform xác nhận tin nhắn đã tới người nhận (webhook receipt).
   * - 'read': người nhận đã đọc (webhook receipt).
   * - 'failed': retry hết attempts hoặc non-retryable error.
   * - Inbound messages luôn là 'sent' (đã có sẵn từ platform).
   *
   * FE subscribe `message_status` event từ gateway → render icon
   * clock → check → double-check xám → double-check xanh. Type đã sẵn để
   * tránh cast hoặc breaking change sau này.
   */
  status?: 'pending' | 'sent' | 'delivered' | 'read' | 'failed' | string;
  error?: string | null;
  /**
   * Bản dịch tin nhắn (nếu có, theo translationTarget được yêu cầu)
   */
  translation?: {
    id?: string;
    targetLanguage: string;
    detectedSourceLanguage?: string | null;
    translatedContent?: string | null;
    status: string;
    errorCode?: string | null;
  } | null;
  /**
   * Dữ liệu dịch outbound (audit)
   */
  originalContent?: string | null;
  outboundTranslationMode?: string | null; // 'ORIGINAL' | 'TRANSLATED'
  outboundTranslationStatus?: string | null; // 'PENDING' | 'COMPLETED' | 'FAILED'
  createdAt: Date | string;
}

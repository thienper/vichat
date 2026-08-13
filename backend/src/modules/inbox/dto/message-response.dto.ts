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
  createdAt: Date | string;
}

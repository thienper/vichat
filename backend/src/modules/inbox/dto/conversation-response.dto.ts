export class CustomerDto {
  id: string;
  name?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  platform?: string | null;
  remoteId?: string | null;
  pipelineStage?: string;
}

export class ConversationResponseDto {
  id: string;
  tenantId: string;
  channelId: string;
  customerId?: string | null;
  platform: string;
  remoteId: string;
  title?: string | null;
  avatarUrl?: string | null; // Chat nhóm: avatar nhóm. Chat riêng: avatar khách.
  isGroup?: boolean;
  tags?: string[];
  lastMessageAt?: Date | string | null;
  lastMessageText?: string | null;
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  customer?: CustomerDto | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

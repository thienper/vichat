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
  /**
   * Phase 3: denormalized Tag.id[] cache (GIN indexed) — đồng bộ với bảng
   * ConversationTag. FE dùng để hiển thị tag chips và filter nhanh.
   *
   * Quan trọng: response PHẢI trả field này để khi user remount inbox (sau khi
   * navigate tab khác rồi quay lại), frontend nhận lại tagIds đã gán trước đó.
   * Trước đây response thiếu field này → remount làm mất tag hiển thị.
   */
  tagIds?: number[];
  lastMessageAt?: Date | string | null;
  lastMessageText?: string | null;
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  /** P2 (Khóa hội thoại VIP): khi true, các quy trình tự động phải bỏ qua hội thoại này. */
  isLocked?: boolean;
  customer?: CustomerDto | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export class CustomerDto {
  id: string;
  name?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  platform?: string | null;
  remoteId?: string | null;
  pipelineStage?: string;
  preferredLanguage?: string | null;
  autoDetectedLanguage?: string | null;
  languageSource?: string | null;
  countryCode?: string | null;
  /**
   * Số lần khách khác đã được gộp VÀO khách này (chưa bị tách lại). > 0 nghĩa là
   * khách này đang đại diện cho nhiều định danh/kênh gộp lại — FE hiển thị badge
   * "Đã gộp" để nhân viên biết.
   */
  mergedCount?: number;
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
   * Denormalized Tag.id[] cache (GIN indexed) — đồng bộ với bảng ConversationTag.
   * FE dùng để hiển thị tag chips và filter nhanh.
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
  /** Bật/tắt riêng Trợ lý AI cho cuộc hội thoại này (null = kế thừa Channel) */
  aiEnabled?: boolean | null;
  /** Khi true, các quy trình tự động phải bỏ qua hội thoại này. */
  isLocked?: boolean;
  /** Đánh dấu cuộc hội thoại đã hoàn tất hỗ trợ / đã chốt đơn */
  isResolved?: boolean;
  resolvedAt?: Date | string | null;
  resolvedBy?: string | null;
  customer?: CustomerDto | null;
  /** SLA: Thời hạn phản hồi đầu tiên */
  firstResponseDueAt?: Date | string | null;
  /** SLA: Thời điểm nhân viên gửi tin phản hồi đầu tiên */
  firstRespondedAt?: Date | string | null;
  /** SLA: Thời điểm hệ thống phát hiện vi phạm và báo động */
  slaEscalatedAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

import { ApiService } from './api.service';
import type {
  MessageTranslationItem,
  CreateTranslationJobsResponse,
  PreviewTranslationResponse,
} from '@/types/translation';

export interface CustomerItem {
  id: string;
  name?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  platform?: string | null;
  remoteId?: string | null;
  pipelineStage?: string;
  /** P2 (Gộp khách hàng đa kênh) — số lần khách khác đã gộp vào khách này. */
  mergedCount?: number;
  preferredLanguage?: string | null;
  autoDetectedLanguage?: string | null;
  languageSource?: string | null;
  languageEvidenceCount?: number;
  countryCode?: string | null;
}

export interface AssigneeInfo {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  role: 'orgadmin' | 'manager' | 'staff';
}

export interface ConversationItem {
  id: string;
  tenantId: string;
  channelId: string;
  customerId?: string | null;
  platform: string;
  remoteId: string;
  title?: string | null;
  avatarUrl?: string | null; // Avatar nhóm (group) hoặc avatar khách (1:1) — backend tính sẵn
  isGroup: boolean;
  /**
   * Legacy: JSON column chứa tag NAMES (string) — sẽ bị xóa sau migration 30 ngày.
   * Vẫn được giữ để backward-compat với code cũ. Dùng `tagIds` cho code mới.
   * @deprecated
   */
  tags: string[];
  /**
   * New schema: array Tag.id (number[]) — dùng cho hiển thị + filter.
   * Cache column GIN indexed ở backend. Auto-sync với ConversationTag table.
   */
  tagIds?: number[];
  lastMessageAt?: string | null;
  lastMessageText?: string | null;
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  /** Bật/tắt riêng Trợ lý AI cho cuộc hội thoại này (null = kế thừa Channel) */
  aiEnabled?: boolean | null;
  /** P2 (Khóa hội thoại VIP): true = mọi quy trình tự động phải bỏ qua hội thoại này. */
  isLocked?: boolean;
  /** Đánh dấu cuộc hội thoại đã hoàn tất hỗ trợ / đã chốt */
  isResolved?: boolean;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  assignedUserId?: string | null; // BR-04: nhân viên đang phụ trách
  /** Thông tin đầy đủ người phụ trách — UI dùng để hiện "đang giữ bởi X" + nút chuyển. */
  assignee?: AssigneeInfo | null;
  /** SLA: Thời hạn phản hồi đầu tiên */
  firstResponseDueAt?: string | null;
  /** SLA: Thời điểm nhân viên gửi tin phản hồi đầu tiên */
  firstRespondedAt?: string | null;
  /** SLA: Thời điểm hệ thống phát hiện vi phạm và báo động */
  slaEscalatedAt?: string | null;
  customer?: CustomerItem | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Sắp xếp danh sách hội thoại đồng bộ với backend:
 * 1. Hội thoại đã ghim (`isPinned = true`) luôn nằm trên cùng.
 * 2. Trong cùng nhóm, sắp theo `lastMessageAt` mới nhất giảm dần (fallback `updatedAt`).
 */
export function sortConversations(list: ConversationItem[]): ConversationItem[] {
  return [...list].sort((a, b) => {
    const aPinned = Boolean(a.isPinned);
    const bPinned = Boolean(b.isPinned);
    if (aPinned !== bPinned) return aPinned ? -1 : 1;

    const timeA = new Date(a.lastMessageAt || a.updatedAt || 0).getTime();
    const timeB = new Date(b.lastMessageAt || b.updatedAt || 0).getTime();
    return timeB - timeA;
  });
}

export interface ReactionItem {
  emoji: string;
  userId: string;
  userName: string;
}

export interface MessageItem {
  id: string;
  tenantId: string;
  conversationId: string;
  platform: string;
  remoteId?: string | null;
  direction: 'inbound' | 'outbound';
  contentType: string;
  content?: string | null;
  mediaUrl?: string | null;
  isAiGenerated: boolean;
  senderName?: string | null;
  senderAvatar?: string | null;
  isRevoked?: boolean;
  isPinned?: boolean;
  reactions?: ReactionItem[] | null;
  replyToId?: string | null;
  forwardedFromId?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
  /**
   * Phase 1.5: outbound message status với 5 trạng thái đầy đủ (clock → check →
   * double-check xám → double-check xanh). Match MessageResponseDto backend.
   * - 'sending': optimistic temp message trước khi API respond (FE-only).
   * - 'pending': đã ghi DB, đang chờ worker gửi qua platform.
   * - 'sent': platform API ack thành công.
   * - 'delivered': người nhận đã nhận (Phase 2 — webhook receipt).
   * - 'read': người nhận đã đọc (Phase 2 — webhook receipt).
   * - 'failed': retry exhausted hoặc non-retryable error.
   */
  status?: 'sending' | 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  /** Lý do gửi thất bại (backend lưu ở Message.error). */
  error?: string | null;
  /**
   * Bản dịch đa ngôn ngữ
   */
  translation?: MessageTranslationItem | null;
  originalContent?: string | null;
  outboundTranslationMode?: string | null;
  outboundTranslationStatus?: string | null;
}

export class FrontendInboxService {
  /**
   * Lấy danh sách hội thoại của tenant (có hỗ trợ phân trang limit/page)
   */
  static async getConversations(
    channelId?: string,
    platform?: string,
    search?: string,
    filterTab?: string,
    limit?: number,
    page?: number,
  ): Promise<ConversationItem[]> {
    try {
      const params = new URLSearchParams();
      if (channelId && channelId !== 'all') params.append('channelId', channelId);
      if (platform && platform !== 'all') params.append('platform', platform);
      if (search) params.append('search', search);
      if (filterTab && filterTab !== 'all') params.append('filterTab', filterTab);
      if (limit) params.append('limit', String(limit));
      if (page) params.append('page', String(page));

      const queryString = params.toString() ? `?${params.toString()}` : '';
      return await ApiService.get<ConversationItem[]>(`/inbox/conversations${queryString}`);
    } catch (err) {
      console.warn('Lỗi tải danh sách hội thoại:', err);
      return [];
    }
  }

  /**
   * Ghim / Bỏ ghim cuộc hội thoại
   */
  static async togglePin(conversationId: string): Promise<ConversationItem> {
    return ApiService.patch<ConversationItem>(`/inbox/conversations/${conversationId}/toggle-pin`, {});
  }

  /**
   * Tắt / Mở nhận tin nhắn từ cuộc hội thoại cụ thể
   */
  static async toggleMute(conversationId: string): Promise<ConversationItem> {
    return ApiService.patch<ConversationItem>(`/inbox/conversations/${conversationId}/toggle-mute`, {});
  }

  /**
   * Đánh dấu cuộc hội thoại đã đọc và reset unreadCount = 0
   */
  static async markAsRead(conversationId: string): Promise<{ success: boolean }> {
    try {
      return await ApiService.patch<{ success: boolean }>(`/inbox/conversations/${conversationId}/read`, {});
    } catch {
      return { success: false };
    }
  }

  /**
   * Cập nhật nhãn (tags) cho cuộc hội thoại — dùng endpoint production mới.
   *
   * Input là mảng Tag.id (number[]). Endpoint mới:
   *   PUT /tags/assign-conversation/:convId
   *   Body: { tagIds: number[] } | { add: number[], remove: number[] }
   *
   * Phase 3 fix: trả về partial ConversationItem với CHỉ tagIds + tags.
   * Caller PHẢI merge vào state hiện tại, không replace toàn bộ conv.
   */
  static async updateTags(
    conversationId: string,
    tagIds: number[],
  ): Promise<Pick<ConversationItem, 'id' | 'tagIds' | 'tags'>> {
    const res = await ApiService.put<{ conversationId: string; tagIds: number[]; tags: any[] }>(
      `/tags/assign-conversation/${conversationId}`,
      { tagIds },
    );
    return {
      id: res.conversationId,
      tagIds: res.tagIds,
      tags: res.tags.map((t) => t.name),
    };
  }

  /**
   * Lấy danh sách tin nhắn của 1 hội thoại (có phân trang limit & cursor before, kèm translationTarget)
   */
  static async getMessages(
    conversationId: string,
    limit: number = 20,
    before?: string,
    translationTarget: string = 'VI',
  ): Promise<{ messages: MessageItem[]; hasMore: boolean }> {
    try {
      const params = new URLSearchParams({ limit: String(limit) });
      if (before) params.append('before', before);
      if (translationTarget) params.append('translationTarget', translationTarget);
      return await ApiService.get<{ messages: MessageItem[]; hasMore: boolean }>(
        `/inbox/messages/${conversationId}?${params.toString()}`,
      );
    } catch (err) {
      console.warn(`Lỗi tải tin nhắn cho hội thoại ${conversationId}:`, err);
      return { messages: [], hasMore: false };
    }
  }

  /**
   * Gửi danh sách messageIds cần dịch theo viewport (batch 5-10 tin)
   */
  static async createTranslationJobs(
    conversationId: string,
    messageIds: string[],
    targetLanguage: string = 'VI',
  ): Promise<CreateTranslationJobsResponse> {
    return ApiService.post<CreateTranslationJobsResponse>(
      `/inbox/conversations/${conversationId}/translation-jobs`,
      {
        messageIds,
        targetLanguage,
        priority: 'viewport',
      },
    );
  }

  /**
   * Xem trước bản dịch cho tin nhắn outbound đang soạn thảo
   */
  static async previewTranslation(
    text: string,
    targetLanguage: string,
    sourceLanguage?: string,
  ): Promise<PreviewTranslationResponse> {
    return ApiService.post<PreviewTranslationResponse>('/inbox/translation/preview', {
      text,
      targetLanguage,
      sourceLanguage,
    });
  }

  /**
   * Gửi tin nhắn phản hồi tới khách hàng (hỗ trợ sendMode 'original' | 'translated')
   */
  static async sendMessage(
    conversationId: string,
    content?: string,
    mediaUrl?: string,
    contentType?: string,
    metadata?: Record<string, any>,
    isAiGenerated?: boolean,
    sendMode?: 'original' | 'translated',
    targetLanguage?: string,
    replyToId?: string | null,
  ): Promise<MessageItem> {
    return ApiService.post<MessageItem>('/inbox/messages/send', {
      conversationId,
      content,
      mediaUrl,
      contentType,
      metadata,
      isAiGenerated,
      sendMode: sendMode || 'original',
      targetLanguage,
      replyToId: replyToId || undefined,
    });
  }

  /**
   * Upload hình ảnh/file lên Cloudflare R2
   */
  static async uploadMedia(file: File): Promise<{ mediaUrl: string; key: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');
    const API_BASE_URL = API_ORIGIN.endsWith('/api/v1') ? API_ORIGIN : `${API_ORIGIN}/api/v1`;

    const res = await fetch(`${API_BASE_URL}/inbox/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Lỗi tải file lên Cloudflare R2');
    }

    return res.json();
  }

  /**
   * Xóa mềm cuộc hội thoại (và ẩn khách hàng CRM)
   */
  static async softDeleteConversation(conversationId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>(`/inbox/conversations/${conversationId}/delete`, {});
  }

  /**
   * Khôi phục cuộc hội thoại từ thùng rác (và hiển thị lại khách hàng CRM)
   */
  static async restoreConversation(conversationId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>(`/inbox/conversations/${conversationId}/restore`, {});
  }

  /**
   * Xóa vĩnh viễn (xóa cứng) sạch toàn bộ dữ liệu cuộc hội thoại & khách hàng từ DB
   */
  static async hardDeleteConversation(conversationId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>(`/inbox/conversations/${conversationId}/permanent`, {});
  }

  /**
   * Lấy danh sách cuộc hội thoại trong Thùng rác
   */
  static async getTrashItems(): Promise<ConversationItem[]> {
    return ApiService.get<ConversationItem[]>('/inbox/trash');
  }

  /**
   * Gán / bỏ gán conversation cho staff. Truyền null để bỏ gán.
   * OrgAdmin / Manager gán tuỳ ý; Staff chỉ chuyển được hội thoại đang gán
   * cho chính mình và bắt buộc truyền `reason`.
   */
  static async assignConversation(
    conversationId: string,
    assigneeUserId: string | null,
    reason?: string,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    return ApiService.post<{ id: string; assignedUserId: string | null }>(
      `/inbox/conversations/${conversationId}/assign`,
      { assigneeUserId, reason },
    );
  }

  /**
   * Staff tự nhận 1 conversation chưa được gán cho ai.
   * Server trả 409 nếu conversation đã có người nhận.
   */
  static async selfClaimConversation(
    conversationId: string,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    return ApiService.post<{ id: string; assignedUserId: string | null }>(
      `/inbox/conversations/${conversationId}/self-claim`,
      {},
    );
  }

  /**
   * Lịch sử gán/chuyển/tự nhận/tự bỏ gán của 1 conversation (cũ → mới).
   */
  static async getAssignmentHistory(conversationId: string): Promise<Array<{
    id: string;
    action: string;
    fromUserId: string | null;
    fromUserName?: string | null;
    toUserId: string | null;
    toUserName?: string | null;
    actorId: string;
    actorName?: string | null;
    reason: string | null;
    createdAt: string;
  }>> {
    return ApiService.get(`/inbox/conversations/${conversationId}/assignment-history`);
  }

  /**
   * P2 (Khóa hội thoại VIP) — chỉ orgadmin/manager. Khi khóa, hệ thống
   * ngừng tự động phân công/tự nhận/tự bỏ gán hội thoại này.
   */
  static async lockConversation(conversationId: string): Promise<{ id: string; isLocked: boolean }> {
    return ApiService.post(`/inbox/conversations/${conversationId}/lock`, {});
  }

  static async unlockConversation(conversationId: string): Promise<{ id: string; isLocked: boolean }> {
    return ApiService.post(`/inbox/conversations/${conversationId}/unlock`, {});
  }

  /**
   * Bật / Tắt riêng Trợ lý AI cho cuộc hội thoại này
   */
  static async toggleConversationAi(
    conversationId: string,
    aiEnabled?: boolean | null,
  ): Promise<ConversationItem> {
    return ApiService.patch<ConversationItem>(`/inbox/conversations/${conversationId}/toggle-ai`, {
      aiEnabled,
    });
  }

  /**
   * Yêu cầu AI gợi ý câu trả lời theo ngữ cảnh cuộc hội thoại (L1 Co-pilot)
   */
  static async generateAiSuggestion(conversationId: string): Promise<{
    conversationId: string;
    suggestion: string;
    productCards?: any[];
    isHandover?: boolean;
    provider?: string;
    model?: string;
  }> {
    return ApiService.post(`/inbox/conversations/${conversationId}/ai-suggest`, {});
  }

  // ── Message Actions ──────────────────────────────────────────

  /** Toggle ghim tin nhắn */
  static async togglePinMessage(messageId: string): Promise<{ id: string; isPinned: boolean }> {
    return ApiService.patch<{ id: string; isPinned: boolean }>(`/inbox/messages/${messageId}/pin`, {});
  }

  /** Thu hồi tin nhắn */
  static async revokeMessage(messageId: string): Promise<{ id: string; isRevoked: boolean }> {
    return ApiService.patch<{ id: string; isRevoked: boolean }>(`/inbox/messages/${messageId}/revoke`, {});
  }

  /** Xóa tin nhắn */
  static async deleteMessage(messageId: string): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/inbox/messages/${messageId}`);
  }

  /** Thả reaction emoji */
  static async reactToMessage(messageId: string, emoji: string): Promise<{ id: string; reactions: ReactionItem[] }> {
    return ApiService.post<{ id: string; reactions: ReactionItem[] }>(`/inbox/messages/${messageId}/react`, { emoji });
  }

  /** Chuyển tiếp tin nhắn */
  static async forwardMessage(messageId: string, targetConversationIds: string[]): Promise<{ success: boolean; sentCount: number }> {
    return ApiService.post<{ success: boolean; sentCount: number }>('/inbox/messages/forward', { messageId, targetConversationIds });
  }

  /**
   * Đánh dấu cuộc hội thoại đã hoàn tất hỗ trợ (Resolved) hoặc Mở lại (Re-open)
   */
  static async toggleResolve(
    conversationId: string,
    isResolved?: boolean,
  ): Promise<{ id: string; isResolved: boolean; resolvedAt: string | null; resolvedBy: string | null }> {
    return ApiService.patch<{ id: string; isResolved: boolean; resolvedAt: string | null; resolvedBy: string | null }>(
      `/inbox/conversations/${conversationId}/resolve`,
      { isResolved },
    );
  }
}

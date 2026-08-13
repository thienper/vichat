import { ApiService } from './api.service';

export interface CustomerItem {
  id: string;
  name?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  platform?: string | null;
  remoteId?: string | null;
  pipelineStage?: string;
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
  assignedUserId?: string | null; // BR-04: nhân viên đang phụ trách
  /** Thông tin đầy đủ người phụ trách — UI dùng để hiện "đang giữ bởi X" + nút chuyển. */
  assignee?: AssigneeInfo | null;
  customer?: CustomerItem | null;
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  status?: 'sending' | 'sent' | 'failed';
}

export class FrontendInboxService {
  /**
   * Lấy danh sách cuộc hội thoại
   */
  static async getConversations(
    channelId?: string,
    platform?: string,
    search?: string,
    filterTab?: string,
  ): Promise<ConversationItem[]> {
    try {
      const params = new URLSearchParams();
      if (channelId && channelId !== 'all') params.append('channelId', channelId);
      if (platform && platform !== 'all') params.append('platform', platform);
      if (search) params.append('search', search);
      if (filterTab && filterTab !== 'all') params.append('filterTab', filterTab);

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
   * Lấy danh sách tin nhắn của 1 hội thoại
   */
  static async getMessages(conversationId: string): Promise<MessageItem[]> {
    try {
      return await ApiService.get<MessageItem[]>(`/inbox/messages/${conversationId}`);
    } catch (err) {
      console.warn(`Lỗi tải tin nhắn cho hội thoại ${conversationId}:`, err);
      return [];
    }
  }

  /**
   * Gửi tin nhắn phản hồi tới khách hàng
   */
  static async sendMessage(
    conversationId: string,
    content?: string,
    mediaUrl?: string,
    contentType?: string,
  ): Promise<MessageItem> {
    return ApiService.post<MessageItem>('/inbox/messages/send', {
      conversationId,
      content,
      mediaUrl,
      contentType,
    });
  }

  /**
   * Upload hình ảnh/file lên Cloudflare R2
   */
  static async uploadMedia(file: File): Promise<{ mediaUrl: string; key: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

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
   * Chỉ OrgAdmin / Manager được phép.
   */
  static async assignConversation(
    conversationId: string,
    assigneeUserId: string | null,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    return ApiService.post<{ id: string; assignedUserId: string | null }>(
      `/inbox/conversations/${conversationId}/assign`,
      { assigneeUserId },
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
}

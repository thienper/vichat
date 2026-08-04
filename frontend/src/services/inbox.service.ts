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

export interface ConversationItem {
  id: string;
  tenantId: string;
  channelId: string;
  customerId?: string | null;
  platform: string;
  remoteId: string;
  title?: string | null;
  lastMessageAt?: string | null;
  lastMessageText?: string | null;
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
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
}

export class FrontendInboxService {
  /**
   * Lấy danh sách cuộc hội thoại
   */
  static async getConversations(
    channelId?: string,
    platform?: string,
    search?: string,
  ): Promise<ConversationItem[]> {
    try {
      const params = new URLSearchParams();
      if (channelId && channelId !== 'all') params.append('channelId', channelId);
      if (platform && platform !== 'all') params.append('platform', platform);
      if (search) params.append('search', search);

      const queryString = params.toString() ? `?${params.toString()}` : '';
      return await ApiService.get<ConversationItem[]>(`/inbox/conversations${queryString}`);
    } catch (err) {
      console.warn('Lỗi tải danh sách hội thoại:', err);
      return [];
    }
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
}

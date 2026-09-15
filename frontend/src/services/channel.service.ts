import { ApiService } from './api.service';

export interface ChannelItem {
  id: string;
  tenantId: string;
  platform: 'zalo' | 'telegram' | 'facebook' | 'instagram' | string;
  name: string;
  uid: string;
  avatarUrl?: string | null;
  isConnected: boolean; // Trạng thái session đăng nhập (connected / disconnected)
  receiveMessages: boolean; // Cấu hình bật/tắt nhận tin từ phần mềm (Mở nhận tin / Tắt nhận tin)
  receiveGroupMessages: boolean; // Cấu hình bật/tắt nhận tin nhóm (Mở nhận tin nhóm / Tắt nhận tin nhóm)
  aiEnabled: boolean;
  aiLevel?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type QrStatusType =
  | 'initializing'
  | 'waiting_scan'
  | 'scanned'
  | 'connecting'
  | 'connected'
  | 'expired'
  | 'declined'
  | 'failed';

export interface InitQrResponse {
  sessionId: string;
  qrCode: string;
  status: QrStatusType;
  expiresIn?: number;
}

export interface QrStatusResponse {
  sessionId: string;
  status: QrStatusType;
  qrCode?: string;
  channel?: ChannelItem;
  message?: string;
}

export interface ZaloFriend {
  userId: string;
  displayName: string;
  avatar?: string | null;
  phone?: string | null;
}

export class ChannelService {
  /**
   * Lấy danh sách kênh chat của tenant.
   * - Mặc định: backend tự scope theo role (OrgAdmin full, Manager/Staff chỉ thấy kênh
   *   được cấp quyền trong bảng StaffChannelAccess).
   * - `scope='all'`: ép OrgAdmin/Manager xem tất cả (dùng cho modal Quyền kênh ở
   *   trang Staff Role). Staff KHÔNG được phép.
   */
  static async getChannels(scope?: 'all'): Promise<ChannelItem[]> {
    try {
      const qs = scope ? `?scope=${scope}` : '';
      return await ApiService.get<ChannelItem[]>(`/channel${qs}`);
    } catch (error) {
      console.warn('Lấy danh sách kênh chat từ backend thất bại:', error);
      return [];
    }
  }

  /**
   * Bắt đầu phiên quét QR Zalo
   */
  static async startZaloQr(): Promise<InitQrResponse> {
    return ApiService.post<InitQrResponse>('/channel/zalo/qr', {});
  }

  /**
   * Lấy trạng thái phiên quét QR Zalo
   */
  static async getZaloQrStatus(sessionId: string): Promise<QrStatusResponse> {
    return ApiService.get<QrStatusResponse>(`/channel/zalo/qr/status/${sessionId}`);
  }

  /**
   * Lấy danh sách bạn bè Zalo
   */
  static async getZaloFriends(channelId: string): Promise<ZaloFriend[]> {
    return ApiService.get<ZaloFriend[]>(`/channel/${channelId}/zalo/friends`);
  }

  /**
   * Bắt đầu phiên quét QR Telegram
   */
  static async startTelegramQr(): Promise<InitQrResponse> {
    return ApiService.post<InitQrResponse>('/channel/telegram/qr', {});
  }

  /**
   * Lấy trạng thái phiên quét QR Telegram
   */
  static async getTelegramQrStatus(sessionId: string): Promise<QrStatusResponse> {
    return ApiService.get<QrStatusResponse>(`/channel/telegram/qr/status/${sessionId}`);
  }

  /**
   * Bật/Tắt nhận tin nhắn từ kênh này (Software toggle Mở / Tắt nhận tin)
   */
  static async toggleReceive(channelId: string, receiveMessages?: boolean): Promise<ChannelItem> {
    return ApiService.patch<ChannelItem>(`/channel/${channelId}/toggle-receive`, {
      receiveMessages,
    });
  }

  /**
   * Bật/Tắt nhận tin nhắn nhóm từ kênh này (Mở nhận tin nhóm / Tắt nhận tin nhóm)
   */
  static async toggleReceiveGroup(channelId: string, receiveGroupMessages?: boolean): Promise<ChannelItem> {
    return ApiService.patch<ChannelItem>(`/channel/${channelId}/toggle-receive-group`, {
      receiveGroupMessages,
    });
  }

  /**
   * Kiểm tra phiên đăng nhập thực tế với Zalo/Telegram/FB/IG xem có bị đăng xuất hay không
   */
  static async checkChannelStatus(channelId: string): Promise<ChannelItem> {
    return ApiService.post<ChannelItem>(`/channel/${channelId}/check-status`, {});
  }

  /**
   * Kiểm tra phiên đăng nhập thực tế của TOÀN BỘ kênh chat trong hệ thống
   */
  static async checkAllChannelsStatus(): Promise<ChannelItem[]> {
    try {
      return await ApiService.post<ChannelItem[]>('/channel/check-all-status', {});
    } catch (error) {
      console.warn('Kiểm tra phiên hàng loạt thất bại:', error);
      return [];
    }
  }

  /**
   * Xóa / Ngắt kết nối / Làm sạch dữ liệu kênh chat theo mode
   */
  static async deleteChannel(
    channelId: string,
    mode: 'disconnect' | 'clear_data' | 'purge_all' = 'disconnect',
  ): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/channel/${channelId}?mode=${mode}`);
  }

  /**
   * Sinh Facebook OAuth Auth URL từ backend
   */
  static async getFacebookAuthUrl(
    displayName?: string,
    purpose?: string,
    note?: string,
  ): Promise<{ authUrl: string }> {
    return ApiService.post<{ authUrl: string }>('/channels/fb-bridge/auth-url', {
      displayName,
      purpose,
      note,
    });
  }

  /**
   * Test kiểm tra cấu hình App Meta + Webhook global
   */
  static async testAppConfig(): Promise<any> {
    return ApiService.get<any>('/channels/fb-bridge/test-app');
  }

  /**
   * Test kiểm tra quyền & trạng thái hoạt động của một Page
   */
  static async testPageConfig(channelId: string): Promise<any> {
    return ApiService.get<any>(`/channels/fb-bridge/test-page/${channelId}`);
  }

  // ── Instagram ──────────────────────────────

  /**
   * Lấy OAuth URL đăng nhập trực tiếp từ Instagram (Instagram Login for Business)
   */
  static async getIgDirectAuthUrl(displayName?: string): Promise<{ authUrl: string }> {
    return ApiService.post<{ authUrl: string }>('/channels/ig-bridge/direct-auth-url', {
      displayName,
    });
  }

  /**
   * Tự dò Instagram Business Account từ các Facebook Pages đã kết nối.
   * Không cần OAuth mới — dùng Page Token đã lưu sẵn.
   */
  static async discoverIgFromFbPages(): Promise<{
    success: boolean;
    addedCount: number;
    scannedPages: number;
    details: { pageName: string; igUsername?: string; status: string }[];
    message: string;
  }> {
    return ApiService.post<{
      success: boolean;
      addedCount: number;
      scannedPages: number;
      details: { pageName: string; igUsername?: string; status: string }[];
      message: string;
    }>('/channels/ig-bridge/discover', {});
  }

  /**
   * Test kiểm tra trạng thái kết nối IG Business Account
   */
  static async testIgConfig(channelId: string): Promise<{
    isReady: boolean;
    accountName: string;
    igUserId: string;
    tokenAlive: boolean;
    webhookActive: boolean;
  }> {
    return ApiService.get<{
      isReady: boolean;
      accountName: string;
      igUserId: string;
      tokenAlive: boolean;
      webhookActive: boolean;
    }>(`/channels/ig-bridge/test/${channelId}`);
  }

  /**
   * Bật/Tắt AI tự động phản hồi cho kênh
   */
  static async toggleAi(channelId: string, aiEnabled?: boolean, aiLevel?: string): Promise<ChannelItem> {
    return ApiService.patch<ChannelItem>(`/channel/${channelId}/toggle-ai`, {
      aiEnabled,
      aiLevel,
    });
  }

  // ── Comment Auto-reply ──────────────────────────────

  static async getCommentConfig(channelId: string): Promise<{
    channelId: string;
    enabled: boolean;
    keywords: string[];
    publicReply: string;
    privateReply: string | null;
  }> {
    return ApiService.get(`/channels/${channelId}/comment-config`);
  }

  static async saveCommentConfig(
    channelId: string,
    dto: {
      enabled?: boolean;
      keywords?: string[];
      publicReply?: string;
      privateReply?: string | null;
    },
  ): Promise<unknown> {
    return ApiService.put(`/channels/${channelId}/comment-config`, dto);
  }
}


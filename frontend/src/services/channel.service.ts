import { ApiService } from './api.service';

export interface ChannelItem {
  id: string;
  tenantId: string;
  platform: 'zalo' | 'telegram' | 'facebook' | string;
  name: string;
  uid: string;
  avatarUrl?: string | null;
  isConnected: boolean; // Trạng thái session đăng nhập (connected / disconnected)
  receiveMessages: boolean; // Cấu hình bật/tắt nhận tin từ phần mềm (Mở nhận tin / Tắt nhận tin)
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
   * Lấy danh sách kênh chat của tenant từ backend
   */
  static async getChannels(): Promise<ChannelItem[]> {
    try {
      return await ApiService.get<ChannelItem[]>('/channel');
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
   * Test gửi tin nhắn thử nghiệm Telegram
   */
  static async testTelegram(channelId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>(`/channel/${channelId}/telegram/test`, {});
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
   * Kiểm tra phiên đăng nhập thực tế với Zalo/Telegram xem có bị đăng xuất hay không
   */
  static async checkChannelStatus(channelId: string): Promise<ChannelItem> {
    return ApiService.post<ChannelItem>(`/channel/${channelId}/check-status`, {});
  }

  /**
   * Xóa kênh chat
   */
  static async deleteChannel(channelId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/channel/${channelId}`);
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
}

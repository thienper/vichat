import { ApiService } from './api.service';

export interface PushConfigResponse {
  publicKey: string;
  isConfigured: boolean;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
}

export interface PushTestResponse {
  success: boolean;
  result: {
    total: number;
    sent: number;
    failed: number;
  };
  diagnostics?: Array<{
    endpoint: string;
    httpCode: number;
    error?: string;
  }>;
}

export class PushService {
  /**
   * Lấy VAPID public key từ backend
   */
  static async getConfig(): Promise<PushConfigResponse> {
    return ApiService.get<PushConfigResponse>('/push/config');
  }

  /**
   * Đăng ký thiết bị push subscription lên backend
   */
  static async subscribe(payload: PushSubscriptionPayload): Promise<{ success: boolean; id: string; endpointToken: string }> {
    return ApiService.post<{ success: boolean; id: string; endpointToken: string }>('/push/subscribe', payload);
  }

  /**
   * Hủy đăng ký push subscription
   */
  static async unsubscribe(endpoint: string): Promise<{ success: boolean }> {
    return ApiService.post<{ success: boolean }>('/push/unsubscribe', { endpoint });
  }

  /**
   * Gửi heartbeat ping khi ứng dụng đang active
   */
  static async ping(endpoint: string): Promise<{ success: boolean }> {
    return ApiService.post<{ success: boolean }>('/push/ping', { endpoint });
  }

  /**
   * Lấy endpoint token cho SW dùng fetch /push/unread-summary
   */
  static async getEndpointToken(endpoint: string): Promise<{ token: string }> {
    return ApiService.post<{ token: string }>('/push/endpoint-token', { endpoint });
  }

  /**
   * Gửi thông báo thử nghiệm tới chính thiết bị hiện tại
   */
  static async testPush(payload?: { title?: string; body?: string; url?: string }): Promise<PushTestResponse> {
    return ApiService.post<PushTestResponse>('/push/test', payload || {});
  }
}

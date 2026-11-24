import { ApiService } from './api.service';

export interface NotificationItem {
  id: string;
  title: string;
  content: string;
  type: 'ticket' | 'campaign' | 'message' | 'system' | 'assignment' | 'handover';
  linkUrl: string | null;
  createdAt: string;
  meta?: Record<string, unknown>;
  isRead?: boolean;
}

export class FrontendNotificationService {
  static async getNotifications(): Promise<NotificationItem[]> {
    return ApiService.get<NotificationItem[]>('/notifications');
  }

  static async markAllAsRead(): Promise<{ success: boolean }> {
    return ApiService.post<{ success: boolean }>('/notifications/read-all', {});
  }
}

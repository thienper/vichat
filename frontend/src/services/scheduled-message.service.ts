import { ApiService } from './api.service';

export type RepeatType = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type ScheduledStatus = 'PENDING' | 'SENT' | 'FAILED' | 'CANCELLED';

export interface ScheduledMessageItem {
  id: string;
  tenantId: string;
  conversationId: string;
  userId?: string | null;
  text?: string | null;
  mediaUrl?: string | null;
  scheduledAt: string;
  repeatType: RepeatType;
  status: ScheduledStatus;
  lastSentAt?: string | null;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduledMessagePayload {
  conversationId: string;
  text?: string;
  mediaUrl?: string;
  scheduledAt: string;
  repeatType?: RepeatType;
}

export interface UpdateScheduledMessagePayload {
  text?: string;
  mediaUrl?: string;
  scheduledAt?: string;
  repeatType?: RepeatType;
}

export class ScheduledMessageService {
  /** Lấy danh sách tin nhắn hẹn giờ đang chờ (PENDING) của 1 hội thoại */
  static async getByConversation(conversationId: string): Promise<ScheduledMessageItem[]> {
    return ApiService.get<ScheduledMessageItem[]>(`/scheduled-message/conversation/${conversationId}`);
  }

  /** Tạo mới tin nhắn hẹn giờ */
  static async create(payload: CreateScheduledMessagePayload): Promise<ScheduledMessageItem> {
    return ApiService.post<ScheduledMessageItem>('/scheduled-message', payload);
  }

  /** Cập nhật tin nhắn hẹn giờ theo ID */
  static async update(id: string, payload: UpdateScheduledMessagePayload): Promise<ScheduledMessageItem> {
    return ApiService.patch<ScheduledMessageItem>(`/scheduled-message/${id}`, payload);
  }

  /** Xóa / Hủy tin nhắn hẹn giờ theo ID */
  static async delete(id: string): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/scheduled-message/${id}`);
  }
}

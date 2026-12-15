import { ApiService } from './api.service';

export interface TaskAssignment {
  id: string;
  customerName: string;
  accountName: string;
  assignedAt: string | null; // ISO — null nếu khách chưa từng được gán (không xảy ra trong danh sách này)
  status: 'viewed' | 'unviewed';
  viewedAt?: string | null; // ISO
}

export interface StaffTaskGroup {
  staffId: string;
  staffName: string;
  avatar?: string;
  color?: string;
  viewedCount: number;
  totalCount: number;
  tasks: TaskAssignment[];
}

export interface UnassignedConversation {
  id: string;
  channelId: string;
  platform: string;
  title: string;
  avatarUrl: string | null;
  isGroup: boolean;
  isLocked: boolean;
  lastMessageAt: string | null;
  lastMessageText: string | null;
  unreadCount: number;
}

export interface EligibleAssignee {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role?: 'manager' | 'staff';
  openCount: number;
  maxConcurrent: number | null;
  isFull: boolean;
}

export interface UnassignedChannel {
  id: string;
  name: string;
  platform: string | null;
  avatarUrl: string | null;
  /** Chỉ những nhân viên được cấp quyền đúng kênh này — nguồn duy nhất để chọn người giao. */
  assignees: EligibleAssignee[];
}

export interface UnassignedQueue {
  total: number;
  conversations: UnassignedConversation[];
  channels: UnassignedChannel[];
}

export interface BulkAssignResult {
  assignedIds: string[];
  failed: Array<{ id: string; message: string }>;
}

export class TaskService {
  /** Hàng chờ hội thoại chưa ai nhận + nhân viên đủ điều kiện theo từng kênh. */
  static async getUnassignedQueue(): Promise<UnassignedQueue> {
    return ApiService.get<UnassignedQueue>('/inbox/conversations/unassigned');
  }

  /** Giao 1 hoặc nhiều hội thoại chưa ai nhận cho 1 nhân viên. */
  static async assignUnassigned(
    conversationIds: string[],
    assigneeUserId: string,
    reason?: string,
  ): Promise<BulkAssignResult> {
    return ApiService.post<BulkAssignResult>('/inbox/conversations/bulk-assign', {
      conversationIds,
      assigneeUserId,
      reason,
    });
  }

  /**
   * Tổng quan khách hàng đã giao cho từng nhân viên (đã xem/chưa xem).
   * Chỉ orgadmin/manager gọi được — 403 nếu staff.
   */
  static async getAssignedTasks(): Promise<{
    totalAssigned: number;
    unviewedCount: number;
    activeStaffCount: number;
    groups: StaffTaskGroup[];
  }> {
    return ApiService.get('/task/assigned');
  }
}

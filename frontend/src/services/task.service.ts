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

export class TaskService {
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

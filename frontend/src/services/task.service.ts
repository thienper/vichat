import { ApiService } from './api.service';

export interface TaskAssignment {
  id: string;
  customerName: string;
  accountName: string;
  assignedAt: string;
  status: 'viewed' | 'unviewed';
  viewedAt?: string;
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
  static async getAssignedTasks(): Promise<{
    totalAssigned: number;
    unviewedCount: number;
    activeStaffCount: number;
    groups: StaffTaskGroup[];
  }> {
    try {
      return await ApiService.get('/task/assigned');
    } catch {
      // Mock data matching the design in user image
      const mockGroups: StaffTaskGroup[] = [
        {
          staffId: 's-1',
          staffName: 'Nghiêm Chí Thiện',
          avatar: 'N',
          color: 'bg-blue-500',
          viewedCount: 1,
          totalCount: 1,
          tasks: [
            {
              id: 't-1',
              customerName: 'Chí Thiện',
              accountName: 'Nguyen Thi Ha',
              assignedAt: '10:55 28/07',
              status: 'viewed',
              viewedAt: '10:56 28/07',
            },
          ],
        },
        {
          staffId: 's-2',
          staffName: 'Nguyễn Thị Hà',
          avatar: 'H',
          color: 'bg-emerald-500',
          viewedCount: 2,
          totalCount: 3,
          tasks: [
            {
              id: 't-2',
              customerName: 'Quỳnh Hương',
              accountName: 'Chí Thiện 🔥',
              assignedAt: '14:20 29/07',
              status: 'viewed',
              viewedAt: '14:25 29/07',
            },
            {
              id: 't-3',
              customerName: 'Nguyễn Thị Kim Linh',
              accountName: 'Chí Thiện 🔥',
              assignedAt: '15:10 29/07',
              status: 'unviewed',
            },
            {
              id: 't-4',
              customerName: 'Minh Đức',
              accountName: 'Nguyen Thi Ha',
              assignedAt: '16:00 29/07',
              status: 'viewed',
              viewedAt: '16:05 29/07',
            },
          ],
        },
      ];

      const totalAssigned = mockGroups.reduce((acc, g) => acc + g.totalCount, 0);
      const unviewedCount = mockGroups.reduce(
        (acc, g) => acc + g.tasks.filter((t) => t.status === 'unviewed').length,
        0,
      );

      return {
        totalAssigned,
        unviewedCount,
        activeStaffCount: mockGroups.length,
        groups: mockGroups,
      };
    }
  }
}

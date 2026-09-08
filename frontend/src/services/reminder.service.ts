import { ApiService } from './api.service';

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  status: 'todo' | 'doing' | 'done';
  priority: 'low' | 'normal' | 'high';
  assignedUserId: string;
  assignedUser?: { id: string; displayName: string | null; username: string; avatarUrl: string | null } | null;
  relatedCustomerId: string | null;
  relatedCustomer?: { id: string; name: string | null } | null;
  createdBy: string;
  responseNote?: string | null;
  responseAt?: string | null;
  proofNote?: string | null;
  proofImages?: string[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  dueAt?: string;
  priority?: 'low' | 'normal' | 'high';
  assignedUserId?: string;
  assignedUserIds?: string[];
  relatedCustomerId?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  dueAt?: string | null;
  priority?: 'low' | 'normal' | 'high';
  status?: 'todo' | 'doing' | 'done';
  assignedUserId?: string;
  relatedCustomerId?: string;
  responseNote?: string;
  proofNote?: string;
  proofImages?: string[];
}

export interface RespondTaskDto {
  responseNote: string;
  status?: 'todo' | 'doing' | 'done';
}

export interface CompleteTaskDto {
  proofNote?: string;
  proofImages?: string[];
}

export class ReminderService {
  static async list(params?: { status?: string; scope?: 'mine' | 'all' }): Promise<TaskItem[]> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.scope) qs.set('scope', params.scope);
    const query = qs.toString();
    return ApiService.get(`/reminders${query ? `?${query}` : ''}`);
  }

  static async create(dto: CreateTaskDto): Promise<TaskItem | { count: number; tasks: TaskItem[] }> {
    return ApiService.post('/reminders', dto);
  }

  /** Giao 1 việc cho TOÀN BỘ nhân viên — mỗi người 1 bản riêng. Chỉ Manager/OrgAdmin. */
  static async createForAll(dto: Omit<CreateTaskDto, 'assignedUserId' | 'assignedUserIds'>): Promise<{ count: number }> {
    return ApiService.post('/reminders/broadcast', dto);
  }

  static async update(id: string, dto: UpdateTaskDto): Promise<TaskItem> {
    return ApiService.put(`/reminders/${id}`, dto);
  }

  static async respond(id: string, dto: RespondTaskDto): Promise<TaskItem> {
    return ApiService.post(`/reminders/${id}/respond`, dto);
  }

  static async complete(id: string, dto?: CompleteTaskDto): Promise<TaskItem> {
    return ApiService.post(`/reminders/${id}/complete`, dto || {});
  }

  static async remove(id: string): Promise<{ success: boolean }> {
    return ApiService.delete(`/reminders/${id}`);
  }
}

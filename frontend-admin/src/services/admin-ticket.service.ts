import { AdminApiService } from './admin-api.service';

export interface TicketReply {
  id: string;
  ticketId: string;
  authorId: string;
  authorType: 'admin' | 'user';
  content: string;
  isInternal: boolean;
  createdAt: string;
  author?: {
    name: string;
    email?: string | null;
    avatarUrl?: string | null;
    role?: string;
  };
}

export interface SupportTicket {
  id: string;
  tenantId: string;
  tenantName?: string;
  userId: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignedTo?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { replies: number };
  tenant?: { id: string; name: string; slug: string };
  creator?: { displayName: string; email: string | null; avatarUrl?: string | null };
  replies?: TicketReply[];
}

export interface TicketListResponse {
  items: SupportTicket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class AdminTicketService {
  static async listTickets(params?: {
    page?: number;
    limit?: number;
    status?: string;
    priority?: string;
  }): Promise<TicketListResponse> {
    return AdminApiService.get<TicketListResponse>('/admin/tickets', params);
  }

  static async getTicketDetail(id: string): Promise<SupportTicket> {
    return AdminApiService.get<SupportTicket>(`/admin/tickets/${id}`);
  }

  static async replyTicket(
    id: string,
    content: string,
    isInternal = false,
  ): Promise<TicketReply> {
    return AdminApiService.post<TicketReply>(`/admin/tickets/${id}/reply`, {
      content,
      isInternal,
    });
  }

  static async updateStatus(id: string, status: string): Promise<SupportTicket> {
    return AdminApiService.patch<SupportTicket>(`/admin/tickets/${id}/status`, {
      status,
    });
  }
}

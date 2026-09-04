import { ApiService } from './api.service';

export interface TicketAuthor {
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
}

export interface TicketReply {
  id: string;
  ticketId: string;
  authorId: string;
  authorType: 'admin' | 'user';
  content: string;
  isInternal: boolean;
  createdAt: string;
  author?: TicketAuthor;
}

export interface SupportTicket {
  id: string;
  tenantId: string;
  userId: string;
  subject: string;
  description: string;
  category: 'general' | 'billing' | 'bug' | 'feature_request' | 'security';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  repliesCount?: number;
  lastReply?: TicketReply | null;
  replies?: TicketReply[];
  creator?: TicketAuthor;
}

export interface TicketListResponse {
  items: SupportTicket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateTicketPayload {
  subject: string;
  description: string;
  category?: string;
  priority?: string;
}

export interface TicketQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  priority?: string;
  search?: string;
}

export class TicketService {
  static async listTickets(params?: TicketQueryParams): Promise<TicketListResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    if (params?.category && params.category !== 'all') query.append('category', params.category);
    if (params?.priority && params.priority !== 'all') query.append('priority', params.priority);
    if (params?.search) query.append('search', params.search);

    const queryString = query.toString();
    return ApiService.get<TicketListResponse>(`/tickets${queryString ? `?${queryString}` : ''}`);
  }

  static async getTicketDetail(id: string): Promise<SupportTicket> {
    return ApiService.get<SupportTicket>(`/tickets/${id}`);
  }

  static async createTicket(payload: CreateTicketPayload): Promise<SupportTicket> {
    return ApiService.post<SupportTicket>('/tickets', payload);
  }

  static async replyTicket(id: string, content: string): Promise<TicketReply> {
    return ApiService.post<TicketReply>(`/tickets/${id}/reply`, { content });
  }

  static async closeTicket(id: string): Promise<SupportTicket> {
    return ApiService.patch<SupportTicket>(`/tickets/${id}/close`, {});
  }
}

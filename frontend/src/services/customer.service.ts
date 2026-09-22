import { ApiService } from './api.service';

export interface CustomerNoteItem {
  id: string;
  content: string;
  createdBy: string;
  createdAt: string;
}

export interface CustomerGroupItem {
  id: string;
  name: string;
  description?: string | null;
  color: string;
  count: number;
  createdAt: string;
}

export interface Customer {
  id: string;
  tenantId?: string;
  channelId?: string | null;
  platform?: string | null;
  remoteId?: string | null;
  conversationId?: string | null;
  name: string;
  phone?: string | null;
  avatar?: string;
  avatarUrl?: string | null;
  color?: string;
  tagBadge?: string | null;
  source: 'telegram' | 'facebook' | 'zalo' | string;
  pipelineStage: 'new' | 'contacted' | 'interested' | 'quoted' | 'closed' | 'lost' | string;
  pipelineStageLabel: string;
  pipelineStageColor: string;
  tags: string[];
  /**
   * New schema: array Tag.id (number[]) — dùng cho hiển thị + filter cache.
   * @see tags legacy để backward-compat (sẽ bị xóa sau migration 30 ngày)
   */
  tagIds?: number[];
  accountName: string;
  assignedStaff?: string;
  dateOfBirth?: string | null;
  createdAt: string;
  notesCount?: number;
  notes?: CustomerNoteItem[];
  groups?: { id: string; name: string }[];
  /** P2 (Gộp khách hàng đa kênh) — số lần khách khác đã gộp vào khách này. */
  mergedCount?: number;
  preferredLanguage?: string | null;
  autoDetectedLanguage?: string | null;
  languageSource?: string | null;
  languageEvidenceCount?: number;
  countryCode?: string | null;
}

export interface GetCustomersResponse {
  customers: Customer[];
  total: number;
  page: number;
  limit: number;
  countsByStage: Record<string, number>;
}

export interface MergeLogItem {
  id: string;
  primaryId: string;
  primaryName: string | null;
  primaryPlatform: string | null;
  secondaryId: string;
  secondaryName: string | null;
  secondaryPlatform: string | null;
  phone: string | null;
  mergedBy: string;
  mergedAt: string;
  undone: boolean;
  undoneBy: string | null;
  undoneAt: string | null;
}

export class CustomerService {
  /**
   * Lấy danh sách khách hàng từ Backend kèm bộ lọc & thống kê
   */
  static async getCustomers(params?: {
    search?: string;
    stage?: string;
    platform?: string;
    channelId?: string;
    groupId?: string;
    tagId?: string;
    page?: number;
    limit?: number;
  }): Promise<GetCustomersResponse> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.search) searchParams.append('search', params.search);
      if (params?.stage) searchParams.append('stage', params.stage);
      if (params?.platform) searchParams.append('platform', params.platform);
      if (params?.channelId) searchParams.append('channelId', params.channelId);
      if (params?.groupId) searchParams.append('groupId', params.groupId);
      if (params?.tagId) searchParams.append('tagId', params.tagId);
      if (params?.page) searchParams.append('page', String(params.page));
      if (params?.limit) searchParams.append('limit', String(params.limit));

      const queryString = searchParams.toString();
      const endpoint = queryString ? `/customer?${queryString}` : '/customer';

      return await ApiService.get<GetCustomersResponse>(endpoint);
    } catch (error) {
      console.warn('Lấy danh sách khách hàng từ backend thất bại:', error);
      return {
        customers: [],
        total: 0,
        page: 1,
        limit: 50,
        countsByStage: { all: 0, new: 0, contacted: 0, interested: 0, quoted: 0, closed: 0, lost: 0 },
      };
    }
  }

  /**
   * Lấy chi tiết thông tin 1 khách hàng
   */
  static async getCustomerDetail(id: string): Promise<Customer> {
    return ApiService.get<Customer>(`/customer/${id}`);
  }

  /**
   * Cập nhật thông tin khách hàng (tên, SĐT, pipeline stage, nhãn...)
   */
  static async updateCustomer(
    id: string,
    dto: {
      name?: string;
      phone?: string;
      dateOfBirth?: string | null;
      pipelineStage?: string;
      estimatedValue?: number;
      tags?: number[] | string[];
      tagIds?: number[];
      preferredLanguage?: string | null;
      languageSource?: string | null;
      countryCode?: string | null;
    },
  ): Promise<Customer> {
    return ApiService.patch<Customer>(`/customer/${id}`, dto);
  }

  /**
   * Thêm ghi chú mới cho khách hàng
   */
  static async addNote(customerId: string, content: string): Promise<CustomerNoteItem> {
    return ApiService.post<CustomerNoteItem>(`/customer/${customerId}/notes`, { content });
  }

  /**
   * Xóa ghi chú của khách hàng
   */
  static async deleteNote(customerId: string, noteId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/customer/${customerId}/notes/${noteId}`);
  }

  /**
   * P2 (Gộp khách hàng đa kênh) — gợi ý khách hàng khác trùng số điện thoại.
   */
  static async getDuplicateCandidates(customerId: string): Promise<Array<{
    id: string;
    name: string | null;
    phone: string | null;
    avatarUrl: string | null;
    platform: string | null;
    channelId: string | null;
    createdAt: string;
  }>> {
    return ApiService.get(`/customer/${customerId}/duplicates`);
  }

  /**
   * Gộp `secondaryId` vào khách hàng `primaryId`. Chỉ orgadmin/manager.
   */
  static async mergeCustomers(primaryId: string, secondaryId: string): Promise<{ id: string }> {
    return ApiService.post(`/customer/${primaryId}/merge`, { secondaryId });
  }

  /**
   * Lịch sử gộp liên quan tới 1 khách hàng (cả 2 chiều: đã gộp vào / bị gộp).
   */
  static async getMergeHistory(customerId: string): Promise<MergeLogItem[]> {
    return ApiService.get(`/customer/${customerId}/merge-history`);
  }

  /**
   * "Tách ra" — hoàn tác đúng 1 lần gộp cụ thể. Chỉ orgadmin/manager.
   */
  static async undoMerge(logId: string): Promise<{ id: string }> {
    return ApiService.post(`/customer/merge-logs/${logId}/undo`, {});
  }

  /**
   * Lấy danh sách nhóm đối tượng khách hàng (Customer Audience Groups)
   */
  static async getCustomerGroups(): Promise<CustomerGroupItem[]> {
    try {
      return await ApiService.get<CustomerGroupItem[]>('/customer/groups');
    } catch (error) {
      console.warn('Lấy nhóm đối tượng từ backend thất bại:', error);
      return [];
    }
  }

  /**
   * Tạo nhóm đối tượng khách hàng mới
   */
  static async createCustomerGroup(dto: {
    name: string;
    description?: string;
    color?: string;
    customerIds?: string[];
    pipelineStage?: string;
  }): Promise<CustomerGroupItem> {
    return ApiService.post<CustomerGroupItem>('/customer/groups', dto);
  }

  /**
   * Xóa nhóm đối tượng khách hàng
   */
  static async deleteCustomerGroup(groupId: string): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/customer/groups/${groupId}`);
  }
}

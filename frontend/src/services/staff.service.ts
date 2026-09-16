import { ApiService } from './api.service';

/**
 * Shape trả về từ backend `GET /api/v1/staff`.
 * Match `backend/src/modules/staff/dto/staff-response.dto.ts`.
 */
export interface StaffMember {
  id: string;
  tenantId: string;
  username: string;
  email: string;
  phone: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  role: 'orgadmin' | 'manager' | 'staff';
  isActive: boolean;
  failedLogins: number;
  lockedUntil: string | null;
  createdAt: string;
  updatedAt: string;
  activatedAt: string | null;
  workload: {
    assignedConversations: number;
    assignedCustomers: number;
  };
  /** P1 (Giao việc): null = không giới hạn số hội thoại auto-assign cùng lúc. */
  maxConcurrentConversations: number | null;
  /** Danh sách quyền đã tùy biến riêng cho user (mảng rỗng nếu dùng quyền vai trò) */
  permissions?: string[];
  /** Danh sách quyền thực tế có hiệu lực */
  effectivePermissions?: string[];
}

export type PermissionCategoryKey =
  | 'inbox_crm'
  | 'sales_tools'
  | 'operations'
  | 'automation_cfg';

export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
  category: PermissionCategoryKey;
  defaultForStaff: boolean;
  order: number;
}

export interface PermissionCategoryMeta {
  label: string;
  description: string;
  icon: string;
  order: number;
}

export interface PermissionMetadataResponse {
  categories: Record<PermissionCategoryKey, PermissionCategoryMeta>;
  permissions: PermissionDefinition[];
}

export interface StaffPermissionsData {
  userId: string;
  role: string;
  displayName: string;
  permissions: string[];
  effectivePermissions: string[];
  categories: Record<PermissionCategoryKey, PermissionCategoryMeta>;
  availablePermissions: PermissionDefinition[];
}

export interface StaffQuota {
  current: number;
  max: number;
  percent: number;
  remaining: number;
}

export interface ResetPasswordResponse {
  userId: string;
  newPassword: string;
}

export interface StaffAuditEntry {
  id: string;
  actorId: string;
  targetId: string;
  action: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface CreateStaffDto {
  username: string;
  password: string;
  displayName?: string;
  email: string;
  phone?: string;
  role: 'manager' | 'staff';
  /** Optional — cấp quyền channel luôn khi tạo. Truyền [] hoặc bỏ qua = không cấp. */
  channelIds?: string[];
}

/** Body khi admin mời nhân viên qua email — user sẽ kích hoạt qua link. */
export interface InviteStaffDto {
  email: string;
  role: 'manager' | 'staff';
  displayName?: string;
  channelIds?: string[];
}

export interface InviteResponse {
  userId: string;
  emailSent: boolean;
}

/** Thông tin kích hoạt từ token — hiển thị trên /activate page. */
export interface ActivationInfo {
  email: string;
  displayName: string | null;
  role: 'manager' | 'staff';
  tenantName: string;
  expiresAt: string;
  hasPreassignedUsername: boolean;
  suggestedUsername: string;
}

export interface UpdateStaffDto {
  displayName?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  role?: 'manager' | 'staff';
  /** P1 (Giao việc): số hội thoại đang mở tối đa được tự động gán. null = không giới hạn. */
  maxConcurrentConversations?: number | null;
}

/** Một channel trong response từ GET /staff/:id/channel-access. */
export interface ChannelSummary {
  id: string;
  tenantId: string;
  platform: string;
  name: string;
  avatarUrl: string | null;
  isConnected: boolean;
}

export interface ListStaffQuery {
  role?: 'orgadmin' | 'manager' | 'staff';
  status?: 'active' | 'inactive';
  search?: string;
  includeDeleted?: 'true' | 'false';
  /** Chỉ trả về user có quyền truy cập channel này (qua StaffChannelAccess). */
  channelId?: string;
}

export class StaffService {
  /** Lấy quota hiện tại của tenant. */
  static async getQuota(): Promise<StaffQuota> {
    return ApiService.get<StaffQuota>('/staff/quota');
  }

  /** Lấy danh sách nhân viên trong tenant. */
  static async list(query: ListStaffQuery = {}): Promise<StaffMember[]> {
    const params = new URLSearchParams();
    if (query.role) params.set('role', query.role);
    if (query.status) params.set('status', query.status);
    if (query.search) params.set('search', query.search);
    if (query.includeDeleted) params.set('includeDeleted', query.includeDeleted);
    if (query.channelId) params.set('channelId', query.channelId);
    const qs = params.toString();
    return ApiService.get<StaffMember[]>(`/staff${qs ? `?${qs}` : ''}`);
  }

  /** Tạo nhân viên mới (BR-03 quota + BR-04 role scope). */
  static async create(dto: CreateStaffDto): Promise<StaffMember> {
    return ApiService.post<StaffMember>('/staff', dto);
  }

  /** Cập nhật một phần thông tin. */
  static async update(id: string, dto: UpdateStaffDto): Promise<StaffMember> {
    return ApiService.patch<StaffMember>(`/staff/${id}`, dto);
  }

  /** Khóa / mở khóa tài khoản. */
  static async toggleActive(id: string): Promise<StaffMember> {
    return ApiService.post<StaffMember>(`/staff/${id}/toggle-active`, {});
  }

  /**
   * Reset mật khẩu. Nếu không truyền newPassword, server sẽ tự sinh.
   * Trả về plain-text mật khẩu — caller chịu trách nhiệm che giấu / xoá khỏi UI.
   */
  static async resetPassword(
    id: string,
    dto: { newPassword?: string; generateOnly?: boolean } = {},
  ): Promise<ResetPasswordResponse> {
    return ApiService.post<ResetPasswordResponse>(
      `/staff/${id}/reset-password`,
      dto,
    );
  }

  /** Xóa mềm (đặt isActive=false). OrgAdmin only. */
  static async softDelete(id: string): Promise<StaffMember> {
    return ApiService.post<StaffMember>(`/staff/${id}/soft-delete`, {});
  }

  /** Khôi phục từ xóa mềm. OrgAdmin only. */
  static async restore(id: string): Promise<StaffMember> {
    return ApiService.post<StaffMember>(`/staff/${id}/restore`, {});
  }

  /** Xóa cứng. OrgAdmin only. */
  static async hardDelete(id: string): Promise<{ success: true }> {
    return ApiService.delete<{ success: true }>(`/staff/${id}`);
  }

  /** Lịch sử thao tác trên nhân viên (tối đa 100). */
  static async getAuditLog(id: string): Promise<StaffAuditEntry[]> {
    return ApiService.get<StaffAuditEntry[]>(`/staff/${id}/audit-log`);
  }

  /**
   * Mời nhân viên qua email. Hệ thống tạo user inactive + gửi email link kích hoạt.
   * Trả về { userId, emailSent } — nếu emailSent=false vẫn tạo user OK,
   * nhưng admin có thể bấm "Gửi lại lời mời" sau.
   */
  static async invite(dto: InviteStaffDto): Promise<InviteResponse> {
    return ApiService.post<InviteResponse>('/staff/invite', dto);
  }

  /** Gửi lại email kích hoạt cho user đang ở trạng thái pending. */
  static async resendInvite(id: string): Promise<{ emailSent: boolean }> {
    return ApiService.post<{ emailSent: boolean }>(`/staff/${id}/resend-invite`, {});
  }

  /** Public — lấy thông tin kích hoạt từ token (không cần login). */
  static async getActivationInfo(token: string): Promise<ActivationInfo> {
    return ApiService.get<ActivationInfo>(
      `/staff/activate-info?token=${encodeURIComponent(token)}`,
    );
  }

  /** Public — kích hoạt tài khoản + đặt password (không cần login). */
  static async activate(dto: {
    token: string;
    password: string;
    username?: string;
  }): Promise<StaffMember> {
    return ApiService.post<StaffMember>('/staff/activate', dto);
  }

  /**
   * Lấy danh sách channel mà user được phép truy cập.
   * Dùng cho OrgAdmin/Manager xem quyền.
   */
  static async getChannelAccess(id: string): Promise<ChannelSummary[]> {
    return ApiService.get<ChannelSummary[]>(`/staff/${id}/channel-access`);
  }

  /**
   * Lấy danh sách channel của chính user đang đăng nhập.
   * Dùng cho Staff/Manager tự biết mình có quyền trên những kênh nào.
   */
  static async getMyChannelAccess(): Promise<ChannelSummary[]> {
    return ApiService.get<ChannelSummary[]>(`/staff/me/channel-access`);
  }

  /**
   * Set replace-all channels cho user. Truyền [] để thu hồi toàn bộ.
   * OrgAdmin/Manager.
   */
  static async setChannelAccess(
    id: string,
    channelIds: string[],
  ): Promise<ChannelSummary[]> {
    return ApiService.put<ChannelSummary[]>(`/staff/${id}/channel-access`, {
      channelIds,
    });
  }

  /**
   * Lấy danh mục metadata toàn bộ quyền hạn & nhóm quyền.
   */
  static async getPermissionMetadata(): Promise<PermissionMetadataResponse> {
    return ApiService.get<PermissionMetadataResponse>('/staff/permissions/metadata');
  }

  /**
   * Lấy chi tiết phân quyền của 1 nhân viên.
   */
  static async getPermissions(id: string): Promise<StaffPermissionsData> {
    return ApiService.get<StaffPermissionsData>(`/staff/${id}/permissions`);
  }

  /**
   * Cập nhật danh sách phân quyền cho nhân viên.
   */
  static async setPermissions(id: string, permissions: string[]): Promise<StaffMember> {
    return ApiService.put<StaffMember>(`/staff/${id}/permissions`, { permissions });
  }
}

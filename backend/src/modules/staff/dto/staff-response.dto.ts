/**
 * Chuẩn response trả về cho FE — không bao giờ chứa passwordHash, activationToken.
 * Tất cả endpoint staff list/get đều dùng shape này.
 */
export interface StaffWorkloadDto {
  assignedConversations: number;
  assignedCustomers: number;
}

export class StaffResponseDto {
  id!: string;
  tenantId!: string;
  username!: string;
  email!: string;
  phone!: string | null;
  displayName!: string | null;
  avatarUrl!: string | null;
  role!: 'orgadmin' | 'manager' | 'staff';
  isActive!: boolean;
  failedLogins!: number;
  lockedUntil!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
  activatedAt!: Date | null;
  workload!: StaffWorkloadDto;
  /** P1 (Giao việc): null = không giới hạn số hội thoại auto-assign cùng lúc. */
  maxConcurrentConversations!: number | null;
  /** Danh sách quyền đã được tùy biến riêng cho user (hoặc mảng rỗng nếu chưa tùy biến) */
  permissions!: string[];
  /** Danh sách quyền thực tế có hiệu lực (đã resolve từ vai trò hoặc tùy biến) */
  effectivePermissions!: string[];
}

export class StaffQuotaDto {
  current!: number;
  max!: number;
  percent!: number; // 0..100
  remaining!: number;
}

export class StaffResetPasswordResponseDto {
  userId!: string;
  /** Plain-text mật khẩu mới. CHỈ trả về 1 lần duy nhất, FE không lưu lại. */
  newPassword!: string;
}

export class StaffAuditLogDto {
  id!: string;
  actorId!: string;
  targetId!: string;
  action!: string;
  meta!: Record<string, unknown> | null;
  createdAt!: Date;
}

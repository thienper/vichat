import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';

/**
 * Phân quyền cho module Tag (Channel-only MVP).
 *
 * Quy tắc:
 *   - VIEW:    Mọi user đã đăng nhập trong tenant (trả về tags active).
 *   - CREATE:  OrgAdmin / Manager (Role.name ∈ {'admin', 'orgadmin', 'manager'}).
 *   - EDIT:    OrgAdmin / Manager. Trừ tag.isSystem=true → chỉ SuperAdmin.
 *   - DELETE:  OrgAdmin / Manager. Trừ tag.isSystem=true → chỉ SuperAdmin.
 *   - ARCHIVE: OrgAdmin / Manager. Service chặn hard archive tag.isSystem=true (400).
 *   - APPLY:   Mọi user có quyền truy cập channel của conversation (Channel scope).
 *
 * Về `isSystem`:
 *   - Hiện tại KHÔNG có tag nào được seed với isSystem=true (xem TagService.seedDefaults).
 *   - Flag này RESERVED cho platform-wide tags trong tương lai (vd: tag do ViChat
 *     push xuống cho tất cả tenant trong 1 gói Premium — không ai được đụng).
 *   - Default seeded tags (7 mặc định) hoàn toàn user-managed, kể cả khi user
 *     không thích dùng hết thì xoá/archive/edit thoải mái.
 *
 * Lưu ý:
 *   - 'admin' (SuperAdmin ViChat) có full quyền vượt tenant.
 *   - Mọi check đều scope theo tenantId — không bao giờ tin tưởng giá trị từ client.
 */

export type TagAction = 'view' | 'create' | 'edit' | 'delete' | 'archive' | 'apply';

interface ActorLike {
  id: string;
  tenantId: string;
  role: string; // 'orgadmin' | 'manager' | 'staff' | 'admin'
}

@Injectable()
export class TagPolicy {
  /**
   * Check quyền tổng quát cho một action. Service sẽ gọi method này trước khi mutate.
   */
  can(actor: ActorLike | undefined, action: TagAction, ctx?: { isSystem?: boolean }): boolean {
    if (!actor) return false;

    // SuperAdmin bypass mọi check
    if (actor.role === 'admin') return true;

    switch (action) {
      case 'view':
        // Mọi user authenticated trong tenant đều xem được tag
        return true;

      case 'create':
        // OrgAdmin / Manager
        return actor.role === 'orgadmin' || actor.role === 'manager';

      case 'edit':
        // System tag chỉ SuperAdmin được sửa — Manager/OrgAdmin KHÔNG nên
        // đổi tên/color default vì customer/inbox service CÓ lookup theo name
        // hardcode (vd: 'Khách mới' → 'new'). Đổi tên sẽ gãy downstream.
        // Hiện tại KHÔNG có data path nào set isSystem=true (chỉ reserved
        // cho platform-wide tags tương lai) — nên check này là defensive.
        if (ctx?.isSystem) {
          return false; // SuperAdmin đã bypass ở trên
        }
        return actor.role === 'orgadmin' || actor.role === 'manager';

      case 'archive':
        // OrgAdmin / Manager — isSystem chặn ở service (BAD_REQUEST).
        return actor.role === 'orgadmin' || actor.role === 'manager';

      case 'delete':
        if (ctx?.isSystem) {
          // System tag: chỉ SuperAdmin (admin) mới được xóa → đã return true ở trên.
          // Hiện tại không có tag nào isSystem=true — check này chỉ trigger khi
          // tương lai có platform-wide tags cần bảo vệ.
          return false;
        }
        return actor.role === 'orgadmin' || actor.role === 'manager';

      case 'apply':
        // Mọi user trong tenant đều apply được (channel scope sẽ do service check riêng)
        return true;

      default:
        return false;
    }
  }

  /**
   * Guard-friendly helpers cho controller decorator.
   *
   * @deprecated Chưa có call site. Nếu dùng trong tương lai, prefer `can()` để
   * giữ unified RBAC path. Helper này chỉ nhận role check đơn giản, không cover
   * isSystem, channel scope, v.v.
   */
  requireRole(actor: ActorLike | undefined, roles: ('orgadmin' | 'manager' | 'staff')[]): void {
    if (!actor) {
      throw new Error('UNAUTHORIZED');
    }
    if (actor.role === 'admin') return; // bypass
    if (!roles.includes(actor.role as never)) {
      throw new Error('FORBIDDEN');
    }
  }
}
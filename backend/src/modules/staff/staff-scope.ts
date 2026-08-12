import { Prisma } from '@prisma/client';

export interface ActorScope {
  id: string;
  tenantId: string;
  role: 'orgadmin' | 'manager' | 'staff';
}

/**
 * `null`  = OrgAdmin (no filter) — caller sẽ giữ nguyên `where`.
 * `[]`    = Manager/Staff chưa được cấp channel nào — deny hoàn toàn.
 * `[ids]` = Manager/Staff có quyền trên các channel này — Prisma `in` filter.
 */
export type AccessibleChannelIds = string[] | null;

/**
 * BR-04 — Áp dụng scope cho Staff:
 *   orgadmin | manager  → xem tất cả trong tenant
 *   staff               → chỉ xem conversation/customer được gán cho mình
 *                          HOẶC chưa ai nhận (assignedUserId IS NULL)
 */
export function applyStaffAssignmentScope<T extends Prisma.ConversationWhereInput>(
  where: T,
  actor: ActorScope,
): T {
  if (actor.role === 'orgadmin' || actor.role === 'manager') {
    return where;
  }
  return {
    ...where,
    OR: [
      { assignedUserId: actor.id },
      { assignedUserId: null },
    ],
  } as T;
}

/** Tương tự cho Customer (cùng semantics BR-04). */
export function applyStaffCustomerScope<T extends Prisma.CustomerWhereInput>(
  where: T,
  actor: ActorScope,
): T {
  if (actor.role === 'orgadmin' || actor.role === 'manager') {
    return where;
  }
  return {
    ...where,
    OR: [
      { assignedUserId: actor.id },
      { assignedUserId: null },
    ],
  } as T;
}

/**
 * Áp channel access cho Conversation / Customer (cả 2 đều có `channelId`).
 * - `accessibleChannelIds === null` (OrgAdmin) → giữ nguyên `where`.
 * - `accessibleChannelIds === []`  (Staff/Manager không có quyền) → ép về 0 row
 *   bằng cách AND với `id: '__no_access__'` (giá trị sentinel không tồn tại trong DB).
 * - `accessibleChannelIds.length > 0` → AND `channelId IN (...)`.
 */
export function applyChannelScope<
  T extends { channelId?: any } & Record<string, any>,
>(where: T, accessibleChannelIds: AccessibleChannelIds): T {
  if (accessibleChannelIds === null) {
    return where;
  }
  if (accessibleChannelIds.length === 0) {
    return { ...where, id: '__no_access__' } as T;
  }
  return { ...where, channelId: { in: accessibleChannelIds } } as T;
}

/**
 * Wrapper gọn — áp cả channel scope + assignment scope cho Conversation.
 * `actor` chỉ dùng để quyết định có áp assignment scope không; channel scope
 * dựa trên `accessibleChannelIds` đã được query riêng.
 */
export function applyConversationScope(
  where: Prisma.ConversationWhereInput,
  actor: ActorScope,
  accessibleChannelIds: AccessibleChannelIds,
): Prisma.ConversationWhereInput {
  let result = applyChannelScope(where, accessibleChannelIds);
  result = applyStaffAssignmentScope(result, actor);
  return result;
}

export function applyCustomerScope(
  where: Prisma.CustomerWhereInput,
  actor: ActorScope,
  accessibleChannelIds: AccessibleChannelIds,
): Prisma.CustomerWhereInput {
  let result = applyChannelScope(where, accessibleChannelIds);
  result = applyStaffCustomerScope(result, actor);
  return result;
}

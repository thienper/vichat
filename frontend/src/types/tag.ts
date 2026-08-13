/**
 * Tag Module — Type Contracts
 *
 * Mirror với backend TagController / TagAssignService response shape.
 * Khi backend thay đổi, update file này trước rồi mới đến service.
 */

/** Tag đầy đủ (CRUD response) */
export interface Tag {
  id: number;
  tenantId: string;
  groupId: number | null;
  group: TagGroup | null;
  name: string;
  slug: string;
  color: string;
  icon: string | null;
  description: string | null;
  isSystem: boolean;
  archivedAt: string | null;
  /**
   * Phase 3: channel scope. [] = global, ngược lại chỉ áp dụng cho conversation/customer thuộc 1 trong các channel này.
   * Optional ở runtime: nếu BE chưa migrate cột channelIds, key sẽ vắng → FE phải fallback `[]`.
   */
  channelIds?: string[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** Tổng cộng (conversation + customer) */
  usageCount: number;
  conversationCount: number;
  customerCount: number;
}

/** Tag tóm tắt (dùng trong picker, badge, filter) */
export interface TagSummary {
  id: number;
  name: string;
  color: string;
  slug?: string;
  group?: { id: number; name: string; color: string | null } | null;
  /** Phase 3: channel scope tóm tắt. Optional vì API legacy có thể không trả. */
  channelIds?: string[];
}

/** TagGroup (visual grouping) */
export interface TagGroup {
  id: number;
  tenantId: string;
  name: string;
  color: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  tagCount: number;
}

/** Response trả về khi assign tag cho conversation/customer */
export interface TagAssignmentResult {
  /** conversationId hoặc customerId */
  id: string;
  tagIds: number[];
  tags: TagSummary[];
}

/** Payload cho create tag */
export interface CreateTagPayload {
  name: string;
  color?: string;
  groupId?: number | null;
  icon?: string | null;
  description?: string | null;
  /** Phase 3: channel scope. [] hoặc undefined = global. */
  channelIds?: string[];
}

/** Payload cho update tag */
export interface UpdateTagPayload {
  name?: string;
  color?: string;
  groupId?: number | null;
  icon?: string | null;
  description?: string | null;
  /** Phase 3: nếu truyền sẽ ghi đè hoàn toàn scope cũ. */
  channelIds?: string[];
}

/** Payload cho assign tag */
export interface AssignTagPayload {
  /** Set thẳng (idempotent) — dùng cái này cho đơn giản */
  tagIds?: number[];
  /** Hoặc diff: thêm */
  add?: number[];
  /** Diff: bỏ */
  remove?: number[];
}

/** Query list tag */
export interface QueryTagParams {
  q?: string;
  groupId?: number;
  /** "true" = cả archived, "false" = chỉ active, "only" = chỉ archived */
  archived?: 'true' | 'false' | 'only';
  page?: number;
  limit?: number;
  /** Phase 3: filter theo channel — chỉ trả tag global hoặc tag có chứa channelId. */
  channelId?: string;
}

/** Paginated list response */
export interface PaginatedTags {
  items: Tag[];
  total: number;
  page: number;
  limit: number;
}
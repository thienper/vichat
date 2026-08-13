import { ApiService } from './api.service';
import type {
  Tag,
  TagSummary,
  TagGroup,
  CreateTagPayload,
  UpdateTagPayload,
  AssignTagPayload,
  QueryTagParams,
  PaginatedTags,
  TagAssignmentResult,
} from '../types/tag';

/**
 * TagService — production API client cho Tag module.
 *
 * Endpoints (Backend):
 *   GET    /api/v1/tags                    - list (paginated)
 *   GET    /api/v1/tags/:id                - detail
 *   POST   /api/v1/tags                    - create
 *   PATCH  /api/v1/tags/:id                - update
 *   POST   /api/v1/tags/:id/archive        - archive
 *   POST   /api/v1/tags/:id/restore        - restore
 *   DELETE /api/v1/tags/:id                - hard delete
 *
 *   PUT    /api/v1/tags/assign-conversation/:convId  - assign to conversation
 *   PUT    /api/v1/tags/assign-customer/:custId       - assign to customer
 *   GET    /api/v1/tags/by-conversation/:convId      - tags của 1 conv
 *   GET    /api/v1/tags/by-customer/:custId           - tags của 1 customer
 *   POST   /api/v1/tags/seed-defaults                 - seed 7 default tags
 *
 *   GET    /api/v1/tag-groups             - list groups
 *   POST   /api/v1/tag-groups             - create group
 *   PATCH  /api/v1/tag-groups/:id         - update group
 *   DELETE /api/v1/tag-groups/:id         - delete group
 */
export class TagService {
  // ── Tag CRUD ──────────────────────────────────────────────

  /**
   * List tags của tenant (mặc định exclude archived).
   * Cache kết quả ở FE 30s để tránh reload liên tục khi mở dropdown nhiều lần.
   */
  static async listTags(params: QueryTagParams = {}): Promise<PaginatedTags> {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.groupId !== undefined) search.set('groupId', String(params.groupId));
    if (params.archived) search.set('archived', params.archived);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    // Phase 3: truyền channelId nếu có → BE chỉ trả tag global HOẶC tag có channelId này trong scope.
    if (params.channelId) search.set('channelId', params.channelId);

    const qs = search.toString();
    return ApiService.get<PaginatedTags>(`/tags${qs ? `?${qs}` : ''}`);
  }

  /** Lấy chi tiết 1 tag */
  static async getTag(id: number): Promise<Tag> {
    return ApiService.get<Tag>(`/tags/${id}`);
  }

  /** Tạo tag mới */
  static async createTag(payload: CreateTagPayload): Promise<Tag> {
    return ApiService.post<Tag>('/tags', payload);
  }

  /** Cập nhật tag */
  static async updateTag(id: number, payload: UpdateTagPayload): Promise<Tag> {
    return ApiService.patch<Tag>(`/tags/${id}`, payload);
  }

  /** Archive (soft delete) */
  static async archiveTag(id: number): Promise<Tag> {
    return ApiService.post<Tag>(`/tags/${id}/archive`);
  }

  /** Restore từ archive */
  static async restoreTag(id: number): Promise<Tag> {
    return ApiService.post<Tag>(`/tags/${id}/restore`);
  }

  /** Hard delete — chỉ OK khi không có assignment */
  static async deleteTag(id: number): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/tags/${id}`);
  }

  /** Force-seed 7 default tags (idempotent) */
  static async seedDefaults(): Promise<{ seeded: number }> {
    return ApiService.post<{ seeded: number }>('/tags/seed-defaults');
  }

  // ── Assign operations ──────────────────────────────────────

  /**
   * Gán tags cho 1 conversation.
   * - Mặc định dùng `tagIds` để set idempotent.
   * - Có thể dùng `add` / `remove` để diff.
   */
  static async assignToConversation(
    conversationId: string,
    payload: AssignTagPayload,
  ): Promise<TagAssignmentResult> {
    return ApiService.put<TagAssignmentResult>(
      `/tags/assign-conversation/${conversationId}`,
      payload,
    );
  }

  /** Gán tags cho 1 customer */
  static async assignToCustomer(
    customerId: string,
    payload: AssignTagPayload,
  ): Promise<TagAssignmentResult> {
    return ApiService.put<TagAssignmentResult>(
      `/tags/assign-customer/${customerId}`,
      payload,
    );
  }

  /** Lấy danh sách tag của 1 conversation */
  static async getConversationTags(
    conversationId: string,
  ): Promise<TagAssignmentResult> {
    return ApiService.get<TagAssignmentResult>(`/tags/by-conversation/${conversationId}`);
  }

  /** Lấy danh sách tag của 1 customer */
  static async getCustomerTags(customerId: string): Promise<TagAssignmentResult> {
    return ApiService.get<TagAssignmentResult>(`/tags/by-customer/${customerId}`);
  }

  // ── TagGroup CRUD ──────────────────────────────────────────

  static async listGroups(): Promise<TagGroup[]> {
    return ApiService.get<TagGroup[]>('/tag-groups');
  }

  static async createGroup(payload: {
    name: string;
    color?: string;
    position?: number;
  }): Promise<TagGroup> {
    return ApiService.post<TagGroup>('/tag-groups', payload);
  }

  static async updateGroup(
    id: number,
    payload: { name?: string; color?: string; position?: number },
  ): Promise<TagGroup> {
    return ApiService.patch<TagGroup>(`/tag-groups/${id}`, payload);
  }

  static async deleteGroup(id: number): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/tag-groups/${id}`);
  }

  // ── Convenience helpers ─────────────────────────────────────

  /**
   * Convert list tags sang TagSummary[] (cho dropdown / picker).
   * Dùng khi đã có list Tag[] đầy đủ và chỉ cần vài field.
   */
  static toSummary(tag: Tag): TagSummary {
    return {
      id: tag.id,
      name: tag.name,
      color: tag.color,
      slug: tag.slug,
      group: tag.group ? { id: tag.group.id, name: tag.group.name, color: tag.group.color } : null,
      // Phase 3: propagate channelIds để FE filter theo channelId conversation/customer.
      channelIds: tag.channelIds ?? [],
    };
  }
}
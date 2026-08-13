# ADR-0001: Drop legacy `Conversation.tags` JSON column

**Status:** Accepted
**Date:** 2026-08-13
**Author:** Tag module refactor (Phase 0+1)

## Context

Trước khi tái cấu trúc module Tag (xem [prisma/migrations/20260813000000_add_tag_module_production/migration.sql](../../prisma/migrations/20260813000000_add_tag_module_production/migration.sql)), `Conversation.tags` được lưu dưới dạng `Json?` chứa mảng chuỗi tag code (ví dụ `['quoted', 'VIP']`).

Sau khi chuyển sang schema quan hệ (`ConversationTag` + `CustomerTag` + cache `tagIds[]` ở Customer/Conversation), cột JSON cũ vẫn được giữ lại để tương thích ngược với frontend cũ (gọi `PUT /api/v1/inbox/conversations/:id/tags` với body `{ tags: string[] }`).

## Decision

Sau **30 ngày** kể từ khi migration `20260813000000` được apply lên production, cột `Conversation.tags` sẽ được drop. Sau thời điểm đó:

- Endpoint `updateTags` legacy sẽ bị gỡ khỏi controller.
- Toàn bộ consumer (`customer.service.ts`, `inbox.service.ts`) sẽ chuyển sang dùng `tagIds[]` cache + `ConversationTag`/`CustomerTag` quan hệ.
- Frontend sẽ dùng endpoint mới `PUT /api/v1/tags/assign-conversation/:id` với body `{ tagIds: number[] }`.

## Migration plan

1. **Tag migration date** (Anchor T0): tính từ ngày `20260813000000_add_tag_module_production` được apply lên production.
2. **T0 → T0+30 ngày:** dual-write cả JSON column và quan hệ mới. Frontend cũ vẫn hoạt động.
3. **T0+30 ngày:**
   - Tạo migration `drop_conversation_tags_json_column`:
     ```sql
     ALTER TABLE "Conversation" DROP COLUMN "tags";
     ```
   - Xóa `Legacy behavior` block trong `inbox.service.ts:updateTags` và controller route.
   - Xóa `tagCodeToLabel` map hardcoded ở `customer.service.ts` và `inbox.service.ts`.
   - Update `UpdateCustomerDto.tags` DTO thành `tagIds: number[]` (đã có sẵn ở `AssignTagDto`).

## Rollback

Nếu phát hiện regression sau khi drop, có thể tạo migration ngược:

```sql
ALTER TABLE "Conversation" ADD COLUMN "tags" JSONB;
-- Backfill từ ConversationTag + Tag:
UPDATE "Conversation" c
SET "tags" = (
  SELECT array_agg(t.name ORDER BY ct."assignedAt")
  FROM "ConversationTag" ct
  JOIN "Tag" t ON t.id = ct."tagId"
  WHERE ct."conversationId" = c.id
);
```

## Open questions

- [ ] Có cần track migration date qua audit log? (khuyến nghị: thêm row vào `StaffAuditLog` hoặc 1 bảng `MigrationLog` riêng).
- [ ] Có cần feature flag `LEGACY_TAGS_ENABLED` để toggle từ xa, thay vì fix cứng 30 ngày?
- [ ] Frontend có đang còn consumer nào dùng `tags: string[]` không? (cần grep `services/*` để xác nhận).

## References

- [prisma/schema.prisma:185-219](../../prisma/schema.prisma#L185-L219) — `Conversation.tags` definition với comment `@deprecated`.
- [prisma/migrations/20260813000000_add_tag_module_production/migration.sql](../../prisma/migrations/20260813000000_add_tag_module_production/migration.sql) — Migration thay thế hệ quan hệ.
- [backend/src/modules/inbox/inbox.service.ts:262-339](../../src/modules/inbox/inbox.service.ts#L262-L339) — `updateTags` legacy path.
- [backend/src/modules/customer/customer.service.ts:325-378](../../src/modules/customer/customer.service.ts#L325-L378) — `updateCustomer` legacy tag path.

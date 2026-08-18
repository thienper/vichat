-- P2 (Gộp khách hàng đa kênh) — bảng lưu lịch sử mỗi lần gộp khách hàng, để
-- (a) hiển thị "Lịch sử gộp" trong UI, và (b) cho phép "Tách ra" hoàn tác
-- đúng lần gộp đó (trả lại hội thoại/ghi chú/nhãn/nhóm đã chuyển, khôi phục
-- khách hàng phụ đã bị xóa mềm).
--
-- Không bao gồm phần drift "StaffChannelAccess" DROP COLUMN "level" (+ DROP
-- TYPE "StaffChannelAccessLevel") thấy trong `prisma migrate diff` — đây là
-- thay đổi phá hủy dữ liệu đã được cố ý loại trừ từ trước (xem migration
-- 20260818080000_fix_tag_tables_drift), giữ nguyên quyết định đó.

CREATE TABLE IF NOT EXISTS "CustomerMergeLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "primaryId" TEXT NOT NULL,
    "primaryName" TEXT,
    "primaryPlatform" TEXT,
    "secondaryId" TEXT NOT NULL,
    "secondaryName" TEXT,
    "secondaryPlatform" TEXT,
    "phone" TEXT,
    "movedConversationIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "movedNoteIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "movedTagIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "droppedTagIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "movedGroupMemberIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "droppedGroupIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mergedBy" TEXT NOT NULL,
    "mergedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "undone" BOOLEAN NOT NULL DEFAULT false,
    "undoneBy" TEXT,
    "undoneAt" TIMESTAMP(3),

    CONSTRAINT "CustomerMergeLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerMergeLog_tenantId_primaryId_idx" ON "CustomerMergeLog"("tenantId", "primaryId");
CREATE INDEX IF NOT EXISTS "CustomerMergeLog_tenantId_secondaryId_idx" ON "CustomerMergeLog"("tenantId", "secondaryId");

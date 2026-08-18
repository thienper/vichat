-- P2 (SLA tracking + escalate): đo thời gian phản hồi đầu tiên kể từ lúc hội
-- thoại được gán, tự động báo quản lý khi quá hạn. Additive only.

-- AlterTable
ALTER TABLE "Conversation"
    ADD COLUMN IF NOT EXISTS "firstResponseDueAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "firstRespondedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "slaEscalatedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Conversation_firstResponseDueAt_idx" ON "Conversation"("firstResponseDueAt");

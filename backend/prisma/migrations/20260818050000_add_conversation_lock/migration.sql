-- P2 (Khóa hội thoại VIP): khi khóa, các quy trình TỰ ĐỘNG (auto-assignment,
-- auto-unassign khi nhân viên bị vô hiệu hóa, self-claim) phải bỏ qua hội
-- thoại này. Additive only.

-- AlterTable
ALTER TABLE "Conversation"
    ADD COLUMN IF NOT EXISTS "isLocked" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "lockedBy" TEXT,
    ADD COLUMN IF NOT EXISTS "lockedAt" TIMESTAMP(3);

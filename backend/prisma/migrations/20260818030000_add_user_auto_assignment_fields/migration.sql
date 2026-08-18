-- P1 (Giao việc — tự động phân công): thêm 2 cột trên User để round-robin
-- công bằng và giới hạn tải/agent. Cả 2 đều nullable, additive only.

-- AlterTable
ALTER TABLE "User"
    ADD COLUMN IF NOT EXISTS "maxConcurrentConversations" INTEGER,
    ADD COLUMN IF NOT EXISTS "lastAutoAssignedAt" TIMESTAMP(3);

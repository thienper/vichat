-- Giao việc (P0): audit trail cho mọi lần đổi Conversation.assignedUserId —
-- gán tay, tự nhận, chuyển việc, hoặc tự động bỏ gán khi nhân viên bị
-- vô hiệu hóa/xóa. Additive only, không đổi cột hiện có.

-- CreateTable
CREATE TABLE IF NOT EXISTS "AssignmentHistory" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "fromUserId" TEXT,
    "toUserId" TEXT,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssignmentHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AssignmentHistory_tenantId_conversationId_createdAt_idx"
    ON "AssignmentHistory"("tenantId", "conversationId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AssignmentHistory_tenantId_toUserId_idx"
    ON "AssignmentHistory"("tenantId", "toUserId");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "AssignmentHistory"
        ADD CONSTRAINT "AssignmentHistory_conversationId_fkey"
        FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- P2 (Task CRM độc lập — "Nhắc việc"): việc cần làm không nhất thiết gắn với
-- 1 hội thoại cụ thể (vd "gọi lại khách sau 3 ngày"). Additive only.

-- CreateTable
CREATE TABLE IF NOT EXISTS "Task" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'todo',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "assignedUserId" TEXT NOT NULL,
    "relatedCustomerId" TEXT,
    "createdBy" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Task_tenantId_assignedUserId_status_idx" ON "Task"("tenantId", "assignedUserId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Task_tenantId_dueAt_idx" ON "Task"("tenantId", "dueAt");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "Task"
        ADD CONSTRAINT "Task_assignedUserId_fkey"
        FOREIGN KEY ("assignedUserId") REFERENCES "User"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "Task"
        ADD CONSTRAINT "Task_relatedCustomerId_fkey"
        FOREIGN KEY ("relatedCustomerId") REFERENCES "Customer"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

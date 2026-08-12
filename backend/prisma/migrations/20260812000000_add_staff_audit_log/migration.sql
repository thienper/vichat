-- Staff Management & Assignment Module
-- 1) New StaffAuditLog table — append-only history of admin/manager actions on staff accounts
-- 2) Supporting index on User(tenantId, isActive) to make quota check fast
--
-- Both changes are non-destructive: additive table + non-unique index.

-- CreateTable
CREATE TABLE IF NOT EXISTS "StaffAuditLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StaffAuditLog_tenantId_targetId_createdAt_idx"
    ON "StaffAuditLog"("tenantId", "targetId", "createdAt");

-- CreateIndex — speeds up "count active staff in tenant" quota check
CREATE INDEX IF NOT EXISTS "User_tenantId_isActive_idx"
    ON "User"("tenantId", "isActive");

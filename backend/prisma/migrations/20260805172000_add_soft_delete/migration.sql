-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_isDeleted_idx" ON "Conversation"("tenantId", "isDeleted");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Customer_tenantId_isDeleted_idx" ON "Customer"("tenantId", "isDeleted");

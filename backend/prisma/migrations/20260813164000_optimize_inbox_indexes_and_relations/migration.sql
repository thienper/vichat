-- Clean up any orphan references before applying foreign key constraints
UPDATE "Conversation" SET "customerId" = NULL WHERE "customerId" IS NOT NULL AND "customerId" NOT IN (SELECT id FROM "Customer");
UPDATE "Conversation" SET "assignedUserId" = NULL WHERE "assignedUserId" IS NOT NULL AND "assignedUserId" NOT IN (SELECT id FROM "User");

-- Drop index if exists to avoid conflicts
DROP INDEX IF EXISTS "Conversation_tenantId_lastMessageAt_idx";
DROP INDEX IF EXISTS "Conversation_tenantId_isDeleted_idx";

-- Create composite index for optimized conversation filtering & sorting
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_isDeleted_isPinned_lastMessageAt_idx" ON "Conversation"("tenantId", "isDeleted", "isPinned" DESC, "lastMessageAt" DESC);
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_remoteId_idx" ON "Conversation"("tenantId", "remoteId");
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_assignedUserId_idx" ON "Conversation"("tenantId", "assignedUserId");
CREATE INDEX IF NOT EXISTS "Conversation_customerId_idx" ON "Conversation"("customerId");
CREATE INDEX IF NOT EXISTS "Customer_tenantId_remoteId_idx" ON "Customer"("tenantId", "remoteId");

-- Add foreign key constraints
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Conversation_customerId_fkey') THEN
        ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Conversation_assignedUserId_fkey') THEN
        ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

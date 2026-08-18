-- Fix schema drift on Tag-related tables (ConversationTag, CustomerTag, Tag,
-- TagGroup, TagRule) that were never migrated after column/constraint changes
-- landed in schema.prisma. This was actively breaking GET /customer with
-- "The column CustomerTag.tenantId does not exist in the current database"
-- (customer list showing empty in the UI).
--
-- Verified row counts before writing this (all small, no destructive risk):
-- CustomerTag=0, ConversationTag=1, Tag=9, TagGroup=1, TagRule=0, TagRuleTag=0.
--
-- Deliberately EXCLUDES "StaffChannelAccess" DROP COLUMN "level" (+ DROP TYPE
-- "StaffChannelAccessLevel") from the same drift check — that IS a real
-- data-loss risk and needs separate confirmation. Leaving that column/enum
-- in the DB is harmless: Prisma Client only touches columns declared in
-- schema.prisma, so an extra undeclared column is simply ignored.

-- DropForeignKey (re-added below after column type changes)
ALTER TABLE "ConversationTag" DROP CONSTRAINT IF EXISTS "ConversationTag_conversationId_fkey";
ALTER TABLE "ConversationTag" DROP CONSTRAINT IF EXISTS "ConversationTag_tagId_fkey";
ALTER TABLE "Tag" DROP CONSTRAINT IF EXISTS "Tag_groupId_fkey";
ALTER TABLE "TagRuleTag" DROP CONSTRAINT IF EXISTS "TagRuleTag_ruleId_fkey";
ALTER TABLE "TagRuleTag" DROP CONSTRAINT IF EXISTS "TagRuleTag_tagId_fkey";

-- DropIndex (superseded by tenant-scoped versions created below)
DROP INDEX IF EXISTS "Conversation_tenantId_isDeleted_isPinned_lastMessageAt_idx";
DROP INDEX IF EXISTS "ConversationTag_conversationId_tagId_key";
DROP INDEX IF EXISTS "CustomerTag_customerId_tagId_key";
DROP INDEX IF EXISTS "TagGroup_tenantId_idx";

-- AlterTable — widen varchar(n) columns to text (matches Prisma String)
ALTER TABLE "ConversationTag"
    ALTER COLUMN "tenantId" SET DATA TYPE TEXT,
    ALTER COLUMN "conversationId" SET DATA TYPE TEXT,
    ALTER COLUMN "assignedBy" SET DATA TYPE TEXT,
    ALTER COLUMN "assignedAt" SET DATA TYPE TIMESTAMP(3),
    ALTER COLUMN "source" SET DATA TYPE TEXT;

-- AlterTable — add missing columns. tenantId gets a throwaway default only so
-- this never fails even if run against a environment with existing rows;
-- default is dropped immediately after since schema.prisma has none.
ALTER TABLE "CustomerTag"
    ADD COLUMN IF NOT EXISTS "addedBy" TEXT,
    ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'manual',
    ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "CustomerTag" ALTER COLUMN "tenantId" DROP DEFAULT;

ALTER TABLE "Tag"
    ALTER COLUMN "slug" SET DATA TYPE TEXT,
    ALTER COLUMN "icon" SET DATA TYPE TEXT,
    ALTER COLUMN "archivedAt" SET DATA TYPE TIMESTAMP(3),
    ALTER COLUMN "createdBy" SET DATA TYPE TEXT,
    ALTER COLUMN "updatedAt" DROP DEFAULT,
    ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3),
    ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMP(3);

ALTER TABLE "TagGroup"
    ALTER COLUMN "tenantId" SET DATA TYPE TEXT,
    ALTER COLUMN "name" SET DATA TYPE TEXT,
    ALTER COLUMN "color" SET DATA TYPE TEXT,
    ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMP(3),
    ALTER COLUMN "createdBy" SET DATA TYPE TEXT,
    ALTER COLUMN "updatedAt" DROP DEFAULT,
    ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);

ALTER TABLE "TagRule"
    ALTER COLUMN "tenantId" SET DATA TYPE TEXT,
    ALTER COLUMN "name" SET DATA TYPE TEXT,
    ALTER COLUMN "matchType" SET DATA TYPE TEXT,
    ALTER COLUMN "createdBy" SET DATA TYPE TEXT,
    ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMP(3),
    ALTER COLUMN "updatedAt" DROP DEFAULT,
    ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_lastMessageAt_idx" ON "Conversation"("tenantId", "lastMessageAt");
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_isDeleted_idx" ON "Conversation"("tenantId", "isDeleted");
CREATE INDEX IF NOT EXISTS "Conversation_tenantId_isDeleted_isPinned_lastMessageAt_idx" ON "Conversation"("tenantId", "isDeleted", "isPinned", "lastMessageAt");
CREATE UNIQUE INDEX IF NOT EXISTS "ConversationTag_tenantId_conversationId_tagId_key" ON "ConversationTag"("tenantId", "conversationId", "tagId");
CREATE INDEX IF NOT EXISTS "CustomerTag_tenantId_idx" ON "CustomerTag"("tenantId");
CREATE INDEX IF NOT EXISTS "CustomerTag_customerId_idx" ON "CustomerTag"("customerId");
CREATE INDEX IF NOT EXISTS "CustomerTag_tagId_idx" ON "CustomerTag"("tagId");
CREATE UNIQUE INDEX IF NOT EXISTS "CustomerTag_tenantId_customerId_tagId_key" ON "CustomerTag"("tenantId", "customerId", "tagId");
CREATE INDEX IF NOT EXISTS "Message_tenantId_remoteId_idx" ON "Message"("tenantId", "remoteId");
CREATE INDEX IF NOT EXISTS "TagRule_tenantId_enabled_idx" ON "TagRule"("tenantId", "enabled");

-- AddForeignKey (re-add after type changes)
DO $$ BEGIN
    ALTER TABLE "Tag" ADD CONSTRAINT "Tag_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TagGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "ConversationTag" ADD CONSTRAINT "ConversationTag_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "ConversationTag" ADD CONSTRAINT "ConversationTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "TagRuleTag" ADD CONSTRAINT "TagRuleTag_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "TagRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "TagRuleTag" ADD CONSTRAINT "TagRuleTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- RenameIndex
ALTER INDEX IF EXISTS "Conversation_tagIds_gin_idx" RENAME TO "Conversation_tagIds_idx";
ALTER INDEX IF EXISTS "Customer_tagIds_gin_idx" RENAME TO "Customer_tagIds_idx";
ALTER INDEX IF EXISTS "Tag_channelIds_gin_idx" RENAME TO "Tag_channelIds_idx";

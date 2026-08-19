-- Tag module production schema (Phase 0+1)
-- Adds Tag, TagGroup, ConversationTag, CustomerTag, TagRuleTag, TagRule tables
-- + TagGroup.createdBy/updatedAt columns
-- + Customer.tagIds denormalized cache column with GIN index

-- ── TagGroup ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "TagGroup" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "color" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "TagGroup_tenantId_idx" ON "TagGroup"("tenantId");
CREATE UNIQUE INDEX IF NOT EXISTS "TagGroup_tenantId_name_key" ON "TagGroup"("tenantId", "name");

-- ── Tag & CustomerTag (clean recreate) ───────────────────────
DROP TABLE IF EXISTS "CustomerTag" CASCADE;
DROP TABLE IF EXISTS "Tag" CASCADE;

CREATE TABLE "Tag" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "groupId" INTEGER REFERENCES "TagGroup"("id") ON DELETE SET NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "color" TEXT NOT NULL DEFAULT '#086AD8',
  "icon" TEXT,
  "description" TEXT,
  "isSystem" BOOLEAN NOT NULL DEFAULT false,
  "archivedAt" TIMESTAMP(3),
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "Tag_tenantId_slug_key" ON "Tag"("tenantId", "slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Tag_tenantId_name_key" ON "Tag"("tenantId", "name");
CREATE INDEX IF NOT EXISTS "Tag_tenantId_idx" ON "Tag"("tenantId");
CREATE INDEX IF NOT EXISTS "Tag_tenantId_archivedAt_idx" ON "Tag"("tenantId", "archivedAt");
CREATE INDEX IF NOT EXISTS "Tag_tenantId_groupId_idx" ON "Tag"("tenantId", "groupId");

-- ── ConversationTag (join) ───────────────────────────────────
-- Cột `assignedBy`/`assignedAt` map theo schema.prisma (không phải `appliedBy`/`createdAt`).
-- FK → Conversation để cascade xóa theo cuộc hội thoại.
CREATE TABLE IF NOT EXISTS "ConversationTag" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL REFERENCES "Conversation"("id") ON DELETE CASCADE,
  "tagId" INTEGER NOT NULL REFERENCES "Tag"("id") ON DELETE CASCADE,
  "assignedBy" TEXT,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" TEXT NOT NULL DEFAULT 'manual',
  CONSTRAINT "ConversationTag_tenantId_conversationId_tagId_key"
    UNIQUE ("tenantId", "conversationId", "tagId")
);

CREATE INDEX IF NOT EXISTS "ConversationTag_tenantId_idx" ON "ConversationTag"("tenantId");
CREATE INDEX IF NOT EXISTS "ConversationTag_conversationId_idx" ON "ConversationTag"("conversationId");
CREATE INDEX IF NOT EXISTS "ConversationTag_tagId_idx" ON "ConversationTag"("tagId");

-- ── CustomerTag (join) ───────────────────────────────────────
-- Cột `addedBy` map theo TagAssignService; schema bổ sung `tenantId`/`source`/`createdAt`
-- để khớp với code và phục vụ audit.
CREATE TABLE IF NOT EXISTS "CustomerTag" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE,
  "tagId" INTEGER NOT NULL REFERENCES "Tag"("id") ON DELETE CASCADE,
  "source" TEXT NOT NULL DEFAULT 'manual',
  "addedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerTag_tenantId_customerId_tagId_key"
    UNIQUE ("tenantId", "customerId", "tagId")
);

CREATE INDEX IF NOT EXISTS "CustomerTag_tenantId_idx" ON "CustomerTag"("tenantId");
CREATE INDEX IF NOT EXISTS "CustomerTag_customerId_idx" ON "CustomerTag"("customerId");
CREATE INDEX IF NOT EXISTS "CustomerTag_tagId_idx" ON "CustomerTag"("tagId");

-- ── TagRule & TagRuleTag ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS "TagRule" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "matchType" TEXT NOT NULL DEFAULT 'any',
  "conditions" JSONB NOT NULL,
  "applyOnce" BOOLEAN NOT NULL DEFAULT true,
  "priority" INTEGER NOT NULL DEFAULT 0,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "TagRule_tenantId_enabled_idx" ON "TagRule"("tenantId", "enabled");

CREATE TABLE IF NOT EXISTS "TagRuleTag" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "ruleId" INTEGER NOT NULL,
  "tagId" INTEGER NOT NULL REFERENCES "Tag"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TagRuleTag_tenantId_ruleId_tagId_key"
    UNIQUE ("tenantId", "ruleId", "tagId")
);

CREATE INDEX IF NOT EXISTS "TagRuleTag_tenantId_idx" ON "TagRuleTag"("tenantId");
CREATE INDEX IF NOT EXISTS "TagRuleTag_ruleId_idx" ON "TagRuleTag"("ruleId");

-- ── Customer.tagIds denormalized cache column ────────────────
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "tagIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];

CREATE INDEX IF NOT EXISTS "Customer_tagIds_gin_idx" ON "Customer" USING GIN ("tagIds");

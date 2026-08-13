-- Tag module production schema (Phase 0+1)
-- Adds Tag, TagGroup, ConversationTag, CustomerTag, TagRuleTag tables
-- + TagGroup.createdBy/updatedAt columns
-- + Customer.tagIds denormalized cache column with GIN index

-- ── TagGroup ─────────────────────────────────────────────────
CREATE TABLE "TagGroup" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "color" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "TagGroup_tenantId_idx" ON "TagGroup"("tenantId");
CREATE UNIQUE INDEX "TagGroup_tenantId_name_key" ON "TagGroup"("tenantId", "name");

-- ── Tag ──────────────────────────────────────────────────────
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

CREATE UNIQUE INDEX "Tag_tenantId_slug_key" ON "Tag"("tenantId", "slug");
CREATE UNIQUE INDEX "Tag_tenantId_name_key" ON "Tag"("tenantId", "name");
CREATE INDEX "Tag_tenantId_idx" ON "Tag"("tenantId");
CREATE INDEX "Tag_tenantId_archivedAt_idx" ON "Tag"("tenantId", "archivedAt");
CREATE INDEX "Tag_tenantId_groupId_idx" ON "Tag"("tenantId", "groupId");

-- ── ConversationTag (join) ───────────────────────────────────
-- Cột `assignedBy`/`assignedAt` map theo schema.prisma (không phải `appliedBy`/`createdAt`).
-- FK → Conversation để cascade xóa theo cuộc hội thoại.
CREATE TABLE "ConversationTag" (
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

CREATE INDEX "ConversationTag_tenantId_idx" ON "ConversationTag"("tenantId");
CREATE INDEX "ConversationTag_conversationId_idx" ON "ConversationTag"("conversationId");
CREATE INDEX "ConversationTag_tagId_idx" ON "ConversationTag"("tagId");

-- ── CustomerTag (join) ───────────────────────────────────────
-- Cột `addedBy` map theo TagAssignService; schema bổ sung `tenantId`/`source`/`createdAt`
-- để khớp với code và phục vụ audit.
CREATE TABLE "CustomerTag" (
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

CREATE INDEX "CustomerTag_tenantId_idx" ON "CustomerTag"("tenantId");
CREATE INDEX "CustomerTag_customerId_idx" ON "CustomerTag"("customerId");
CREATE INDEX "CustomerTag_tagId_idx" ON "CustomerTag"("tagId");

-- ── TagRuleTag (join, forward-declared for Phase 3) ─────────
CREATE TABLE "TagRuleTag" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "ruleId" INTEGER NOT NULL,
  "tagId" INTEGER NOT NULL REFERENCES "Tag"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TagRuleTag_tenantId_ruleId_tagId_key"
    UNIQUE ("tenantId", "ruleId", "tagId")
);

CREATE INDEX "TagRuleTag_tenantId_idx" ON "TagRuleTag"("tenantId");
CREATE INDEX "TagRuleTag_ruleId_idx" ON "TagRuleTag"("ruleId");

-- ── Customer.tagIds denormalized cache column ────────────────
ALTER TABLE "Customer" ADD COLUMN "tagIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];

CREATE INDEX "Customer_tagIds_gin_idx" ON "Customer" USING GIN ("tagIds");

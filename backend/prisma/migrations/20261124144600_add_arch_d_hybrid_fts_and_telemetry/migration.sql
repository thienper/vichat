-- 1. Enable PostgreSQL extensions for ARCH-D Vietnamese Sparse Retrieval (FTS + unaccent + pg_trgm)
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Add ARCH-D retrieval telemetry column to AiAuditLog
ALTER TABLE "AiAuditLog"
  ADD COLUMN IF NOT EXISTS "retrievalTelemetry" JSONB;

-- 3. Add Vietnamese normalized content & tsvector columns to DocumentChunk
ALTER TABLE "DocumentChunk"
  ADD COLUMN IF NOT EXISTS "normalizedContent" TEXT,
  ADD COLUMN IF NOT EXISTS "tsv" tsvector;

-- 4. Backfill existing chunks with Vietnamese unaccented text + tsvector (handles đ/Đ cleanly)
UPDATE "DocumentChunk"
SET
  "normalizedContent" = lower(replace(replace(unaccent("content"), 'đ', 'd'), 'Đ', 'd')),
  "tsv" = to_tsvector('simple', lower(replace(replace(unaccent("content"), 'đ', 'd'), 'Đ', 'd')))
WHERE "normalizedContent" IS NULL OR "tsv" IS NULL;

-- 5. Create ARCH-D indexes (composite tenant+doc, GIN FTS, GIN trigram, JSONB metadata pre-filter)
CREATE INDEX IF NOT EXISTS "DocumentChunk_tenantId_documentId_idx"
  ON "DocumentChunk"("tenantId", "documentId");

CREATE INDEX IF NOT EXISTS "DocumentChunk_tsv_gin_idx"
  ON "DocumentChunk" USING gin ("tsv");

CREATE INDEX IF NOT EXISTS "DocumentChunk_normalizedContent_trgm_idx"
  ON "DocumentChunk" USING gin ("normalizedContent" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "KnowledgeDocument_metadata_gin_idx"
  ON "KnowledgeDocument" USING gin ("metadata");

-- Per-channel tag scoping (Phase 3)
-- Each tag can be scoped to a set of channels; [] = global (visible everywhere).
-- Backward-compat: existing rows get empty array = global, no data backfill needed.

ALTER TABLE "Tag"
  ADD COLUMN "channelIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- GIN index for fast "tags visible in channel X" lookups
CREATE INDEX "Tag_channelIds_idx"
  ON "Tag" USING GIN ("channelIds");

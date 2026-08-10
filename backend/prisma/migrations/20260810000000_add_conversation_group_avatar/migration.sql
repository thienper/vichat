-- Add missing columns to Conversation table: avatarUrl, isGroup, tags
-- These columns were added to schema.prisma but migration was never created

-- AlterTable: Add avatarUrl, isGroup, tags to Conversation
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "isGroup" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "tags" JSONB;

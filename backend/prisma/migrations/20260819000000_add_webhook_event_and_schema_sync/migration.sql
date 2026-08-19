-- Migration: Add WebhookEvent table and ensure Channel.receiveMessages & Conversation.tagIds exist
-- Synchronizes schema.prisma with the migrations directory

-- CreateTable
CREATE TABLE IF NOT EXISTS "WebhookEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channelId" TEXT,
    "platform" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "WebhookEvent_platform_externalId_key" ON "WebhookEvent"("platform", "externalId");
CREATE INDEX IF NOT EXISTS "WebhookEvent_tenantId_idx" ON "WebhookEvent"("tenantId");
CREATE INDEX IF NOT EXISTS "WebhookEvent_receivedAt_idx" ON "WebhookEvent"("receivedAt");

-- Ensure Channel.receiveMessages exists
ALTER TABLE "Channel" ADD COLUMN IF NOT EXISTS "receiveMessages" BOOLEAN NOT NULL DEFAULT true;

-- Ensure Conversation.tagIds exists
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "tagIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
CREATE INDEX IF NOT EXISTS "Conversation_tagIds_idx" ON "Conversation" USING GIN ("tagIds");

-- Migration: Add AI Assistant Module (AiConfig, AiPersona, AiScenario, AiAuditLog)

-- CreateTable AiConfig
CREATE TABLE IF NOT EXISTS "AiConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "masterEnabled" BOOLEAN NOT NULL DEFAULT false,
    "provider" TEXT NOT NULL DEFAULT 'gemini',
    "encryptedApiKey" TEXT,
    "model" TEXT NOT NULL DEFAULT 'gemini-2.0-flash',
    "contextMessageCount" INTEGER NOT NULL DEFAULT 30,
    "autoReplyLevel" TEXT NOT NULL DEFAULT 'L1',
    "typingDelayMinSeconds" INTEGER NOT NULL DEFAULT 2,
    "typingDelayMaxSeconds" INTEGER NOT NULL DEFAULT 5,
    "handoverOnComplaint" BOOLEAN NOT NULL DEFAULT true,
    "productSearchEnabled" BOOLEAN NOT NULL DEFAULT true,
    "maxProductResults" INTEGER NOT NULL DEFAULT 3,
    "prioritizeFeatured" BOOLEAN NOT NULL DEFAULT true,
    "allowedCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "excludedPipelineStages" TEXT[] DEFAULT ARRAY['closed', 'lost']::TEXT[],
    "excludedTags" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "autoKbEnabled" BOOLEAN NOT NULL DEFAULT false,
    "cronHour" TEXT NOT NULL DEFAULT '23:00',
    "costCapPerDay" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "minMessagesPerConv" INTEGER NOT NULL DEFAULT 10,
    "lookbackHours" INTEGER NOT NULL DEFAULT 24,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable AiPersona
CREATE TABLE IF NOT EXISTS "AiPersona" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'shared',
    "channelId" TEXT,
    "name" TEXT NOT NULL,
    "rolePrompt" TEXT NOT NULL,
    "tonePrompt" TEXT NOT NULL,
    "policyPrompt" TEXT NOT NULL,
    "rawMarkdown" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiPersona_pkey" PRIMARY KEY ("id")
);

-- CreateTable AiScenario
CREATE TABLE IF NOT EXISTS "AiScenario" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "matchType" TEXT NOT NULL DEFAULT 'keyword',
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "answer" TEXT NOT NULL,
    "channelId" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiScenario_pkey" PRIMARY KEY ("id")
);

-- CreateTable AiAuditLog
CREATE TABLE IF NOT EXISTS "AiAuditLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "customerId" TEXT,
    "channelId" TEXT,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "promptTokens" INTEGER NOT NULL DEFAULT 0,
    "completionTokens" INTEGER NOT NULL DEFAULT 0,
    "totalCostUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "toolCalls" JSONB,
    "matchedScenarioId" TEXT,
    "generatedReply" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AiConfig_tenantId_key" ON "AiConfig"("tenantId");
CREATE INDEX IF NOT EXISTS "AiConfig_tenantId_idx" ON "AiConfig"("tenantId");
CREATE INDEX IF NOT EXISTS "AiPersona_tenantId_idx" ON "AiPersona"("tenantId");
CREATE UNIQUE INDEX IF NOT EXISTS "AiPersona_tenantId_scope_channelId_key" ON "AiPersona"("tenantId", "scope", "channelId");
CREATE INDEX IF NOT EXISTS "AiScenario_tenantId_isActive_priority_idx" ON "AiScenario"("tenantId", "isActive", "priority");
CREATE INDEX IF NOT EXISTS "AiAuditLog_tenantId_conversationId_createdAt_idx" ON "AiAuditLog"("tenantId", "conversationId", "createdAt");
CREATE INDEX IF NOT EXISTS "AiAuditLog_tenantId_createdAt_idx" ON "AiAuditLog"("tenantId", "createdAt");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiConfig_tenantId_fkey') THEN
        ALTER TABLE "AiConfig" ADD CONSTRAINT "AiConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiPersona_tenantId_fkey') THEN
        ALTER TABLE "AiPersona" ADD CONSTRAINT "AiPersona_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiScenario_tenantId_fkey') THEN
        ALTER TABLE "AiScenario" ADD CONSTRAINT "AiScenario_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AiAuditLog_tenantId_fkey') THEN
        ALTER TABLE "AiAuditLog" ADD CONSTRAINT "AiAuditLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

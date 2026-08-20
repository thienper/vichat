-- CreateTable AntiBanConfig
CREATE TABLE IF NOT EXISTS "AntiBanConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "workHoursEnabled" BOOLEAN NOT NULL DEFAULT true,
    "workHoursFrom" TEXT NOT NULL DEFAULT '07:00 AM',
    "workHoursTo" TEXT NOT NULL DEFAULT '11:30 PM',
    "dailyCapOut" INTEGER NOT NULL DEFAULT 500,
    "minIntervalSec" INTEGER NOT NULL DEFAULT 3,
    "warmUpDays" INTEGER NOT NULL DEFAULT 40,
    "warmUpCapDays1to7" INTEGER NOT NULL DEFAULT 58,
    "warmUpCapDays8to40" INTEGER NOT NULL DEFAULT 500,
    "burstMaxMessages" INTEGER NOT NULL DEFAULT 40,
    "burstSec" INTEGER NOT NULL DEFAULT 240,
    "duplicateMaxCustomers" INTEGER NOT NULL DEFAULT 5,
    "duplicateSec" INTEGER NOT NULL DEFAULT 3600,
    "phoneLookupMaxPer10Min" INTEGER NOT NULL DEFAULT 5,
    "bannerBurstRed" INTEGER NOT NULL DEFAULT 8,
    "bannerCapPercentRed" INTEGER NOT NULL DEFAULT 80,
    "bannerCapPercentYellow" INTEGER NOT NULL DEFAULT 50,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AntiBanConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AntiBanConfig_tenantId_key" ON "AntiBanConfig"("tenantId");
CREATE INDEX IF NOT EXISTS "AntiBanConfig_tenantId_idx" ON "AntiBanConfig"("tenantId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'AntiBanConfig_tenantId_fkey'
    ) THEN
        ALTER TABLE "AntiBanConfig" ADD CONSTRAINT "AntiBanConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable BroadcastCampaign
CREATE TABLE IF NOT EXISTS "BroadcastCampaign" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'text',
    "platform" TEXT NOT NULL DEFAULT 'all',
    "channelId" TEXT,
    "audienceType" TEXT NOT NULL DEFAULT 'all',
    "audienceFilter" JSONB,
    "messageContent" TEXT,
    "mediaUrl" TEXT,
    "scheduledAt" TIMESTAMP(3),
    "isImmediate" BOOLEAN NOT NULL DEFAULT false,
    "intervalSeconds" INTEGER NOT NULL DEFAULT 3,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "totalRecipients" INTEGER NOT NULL DEFAULT 0,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BroadcastCampaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BroadcastCampaign_tenantId_status_idx" ON "BroadcastCampaign"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "BroadcastCampaign_tenantId_createdAt_idx" ON "BroadcastCampaign"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "BroadcastCampaign_status_scheduledAt_idx" ON "BroadcastCampaign"("status", "scheduledAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'BroadcastCampaign_tenantId_fkey'
    ) THEN
        ALTER TABLE "BroadcastCampaign" ADD CONSTRAINT "BroadcastCampaign_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable BroadcastRecipient
CREATE TABLE IF NOT EXISTS "BroadcastRecipient" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sentAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BroadcastRecipient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BroadcastRecipient_campaignId_customerId_key" ON "BroadcastRecipient"("campaignId", "customerId");
CREATE INDEX IF NOT EXISTS "BroadcastRecipient_campaignId_status_idx" ON "BroadcastRecipient"("campaignId", "status");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'BroadcastRecipient_campaignId_fkey'
    ) THEN
        ALTER TABLE "BroadcastRecipient" ADD CONSTRAINT "BroadcastRecipient_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "BroadcastCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable FollowUpRule
CREATE TABLE IF NOT EXISTS "FollowUpRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "condition" TEXT NOT NULL DEFAULT 'no_reply',
    "delayHours" INTEGER NOT NULL DEFAULT 24,
    "maxTimes" INTEGER NOT NULL DEFAULT 1,
    "steps" JSONB,
    "messageTemplate" TEXT,
    "channelIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FollowUpRule_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "FollowUpRule_tenantId_isEnabled_idx" ON "FollowUpRule"("tenantId", "isEnabled");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'FollowUpRule_tenantId_fkey'
    ) THEN
        ALTER TABLE "FollowUpRule" ADD CONSTRAINT "FollowUpRule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable FollowUpLog
CREATE TABLE IF NOT EXISTS "FollowUpLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "customerId" TEXT,
    "stepNumber" INTEGER NOT NULL DEFAULT 1,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "errorMessage" TEXT,

    CONSTRAINT "FollowUpLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "FollowUpLog_tenantId_ruleId_conversationId_idx" ON "FollowUpLog"("tenantId", "ruleId", "conversationId");
CREATE INDEX IF NOT EXISTS "FollowUpLog_conversationId_sentAt_idx" ON "FollowUpLog"("conversationId", "sentAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'FollowUpLog_ruleId_fkey'
    ) THEN
        ALTER TABLE "FollowUpLog" ADD CONSTRAINT "FollowUpLog_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "FollowUpRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable BirthdayConfig
CREATE TABLE IF NOT EXISTS "BirthdayConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "messageTemplate" TEXT NOT NULL,
    "sendHour" TEXT NOT NULL DEFAULT '08:00',
    "minBirthYear" INTEGER,
    "maxBirthYear" INTEGER,
    "channelIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BirthdayConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BirthdayConfig_tenantId_key" ON "BirthdayConfig"("tenantId");
CREATE INDEX IF NOT EXISTS "BirthdayConfig_tenantId_idx" ON "BirthdayConfig"("tenantId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'BirthdayConfig_tenantId_fkey'
    ) THEN
        ALTER TABLE "BirthdayConfig" ADD CONSTRAINT "BirthdayConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateTable BirthdayLog
CREATE TABLE IF NOT EXISTS "BirthdayLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "errorMessage" TEXT,

    CONSTRAINT "BirthdayLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BirthdayLog_tenantId_customerId_year_key" ON "BirthdayLog"("tenantId", "customerId", "year");
CREATE INDEX IF NOT EXISTS "BirthdayLog_tenantId_year_idx" ON "BirthdayLog"("tenantId", "year");

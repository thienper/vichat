-- AlterTable
ALTER TABLE "AdminBanner" 
ADD COLUMN IF NOT EXISTS "fallbackImageUrl" TEXT,
ADD COLUMN IF NOT EXISTS "displayTimeRange" TEXT,
ADD COLUMN IF NOT EXISTS "daysOfWeek" INTEGER[] DEFAULT ARRAY[0, 1, 2, 3, 4, 5, 6]::INTEGER[];

-- AlterTable
ALTER TABLE "EmailCampaign" 
ADD COLUMN IF NOT EXISTS "targetAudience" TEXT NOT NULL DEFAULT 'all',
ADD COLUMN IF NOT EXISTS "specificTenantIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS "recurrence" TEXT NOT NULL DEFAULT 'none',
ADD COLUMN IF NOT EXISTS "campaignType" TEXT NOT NULL DEFAULT 'scheduled',
ADD COLUMN IF NOT EXISTS "nextRunAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "lastRunAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE IF NOT EXISTS "EmailLog" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT,
    "campaignName" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "tenantId" TEXT,
    "tenantName" TEXT,
    "subject" TEXT NOT NULL,
    "content" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "error" TEXT,
    "messageId" TEXT,
    "targetAudience" TEXT,
    "triggerReason" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AiIndustryCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiIndustryCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AiIndustryTemplate" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "icon" TEXT,
    "description" TEXT NOT NULL,
    "systemPrompt" TEXT NOT NULL,
    "sampleFAQs" JSONB,
    "sampleDialogues" JSONB,
    "suggestedTone" TEXT NOT NULL DEFAULT 'professional',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiIndustryTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "EmailLog_campaignId_idx" ON "EmailLog"("campaignId");
CREATE INDEX IF NOT EXISTS "EmailLog_status_idx" ON "EmailLog"("status");
CREATE INDEX IF NOT EXISTS "EmailLog_recipientEmail_idx" ON "EmailLog"("recipientEmail");
CREATE INDEX IF NOT EXISTS "EmailLog_sentAt_idx" ON "EmailLog"("sentAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AiIndustryCategory_name_key" ON "AiIndustryCategory"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "AiIndustryCategory_slug_key" ON "AiIndustryCategory"("slug");
CREATE INDEX IF NOT EXISTS "AiIndustryCategory_isActive_sortOrder_idx" ON "AiIndustryCategory"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AiIndustryTemplate_categoryId_isActive_idx" ON "AiIndustryTemplate"("categoryId", "isActive");
CREATE INDEX IF NOT EXISTS "AiIndustryTemplate_sortOrder_idx" ON "AiIndustryTemplate"("sortOrder");

-- AddForeignKey
ALTER TABLE "EmailLog" DROP CONSTRAINT IF EXISTS "EmailLog_campaignId_fkey";
ALTER TABLE "EmailLog" ADD CONSTRAINT "EmailLog_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "EmailCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiIndustryTemplate" DROP CONSTRAINT IF EXISTS "AiIndustryTemplate_categoryId_fkey";
ALTER TABLE "AiIndustryTemplate" ADD CONSTRAINT "AiIndustryTemplate_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "AiIndustryCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

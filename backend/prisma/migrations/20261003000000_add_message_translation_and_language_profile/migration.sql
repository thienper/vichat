-- CreateEnum
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TranslationStatus') THEN
    CREATE TYPE "TranslationStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'SKIPPED', 'RETRYABLE_FAILED', 'FINAL_FAILED', 'UNKNOWN');
  END IF;
END $$;

-- AlterTable Customer (Additive multi-language profile fields)
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "preferredLanguage" TEXT;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "autoDetectedLanguage" TEXT;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "languageSource" TEXT NOT NULL DEFAULT 'UNKNOWN';
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "languageEvidenceCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "languageConfidence" DOUBLE PRECISION;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "languageDetectedAt" TIMESTAMP(3);
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "countryCode" TEXT;

-- AlterTable Message (Additive translation fields)
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "originalContent" TEXT;
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "outboundTranslationMode" TEXT;
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "outboundTranslationStatus" TEXT;
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "targetLanguage" TEXT;

-- CreateTable MessageTranslation
CREATE TABLE IF NOT EXISTS "MessageTranslation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'DEEPL',
    "targetLanguage" TEXT NOT NULL,
    "detectedSourceLanguage" TEXT,
    "sourceContentHash" TEXT NOT NULL,
    "translationProfileVersion" INTEGER NOT NULL DEFAULT 1,
    "translatedContent" TEXT,
    "status" "TranslationStatus" NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "retryAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "billedCharacters" INTEGER,
    "modelTypeUsed" TEXT,
    "translatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MessageTranslation_tenantId_status_createdAt_idx" ON "MessageTranslation"("tenantId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "MessageTranslation_messageId_idx" ON "MessageTranslation"("messageId");
CREATE UNIQUE INDEX IF NOT EXISTS "MessageTranslation_messageId_targetLanguage_sourceContentHa_key" ON "MessageTranslation"("messageId", "targetLanguage", "sourceContentHash", "translationProfileVersion");

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'MessageTranslation_messageId_fkey'
  ) THEN
    ALTER TABLE "MessageTranslation" ADD CONSTRAINT "MessageTranslation_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

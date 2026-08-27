-- AlterTable AdminBanner to support targetPagesMode and targetUrls
ALTER TABLE "AdminBanner" 
ADD COLUMN IF NOT EXISTS "targetPagesMode" TEXT NOT NULL DEFAULT 'all',
ADD COLUMN IF NOT EXISTS "targetUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

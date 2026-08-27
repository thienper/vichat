-- AlterTable AdminBanner to support dismissPolicy and dismissCooldownMinutes
ALTER TABLE "AdminBanner" 
ADD COLUMN IF NOT EXISTS "dismissPolicy" TEXT NOT NULL DEFAULT 'always_reload',
ADD COLUMN IF NOT EXISTS "dismissCooldownMinutes" INTEGER DEFAULT 1440;

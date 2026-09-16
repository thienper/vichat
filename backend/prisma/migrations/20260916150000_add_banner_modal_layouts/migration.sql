-- AlterTable
ALTER TABLE "AdminBanner" ADD COLUMN "modalLayout" TEXT DEFAULT 'standard_card',
ADD COLUMN "modalSize" TEXT DEFAULT 'standard',
ADD COLUMN "imageFit" TEXT DEFAULT 'contain',
ADD COLUMN "mobileLayout" TEXT DEFAULT 'responsive_card';

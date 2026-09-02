-- AlterTable AdminBanner to support image slider/carousel
ALTER TABLE "AdminBanner" 
ADD COLUMN IF NOT EXISTS "sliderImages" JSONB,
ADD COLUMN IF NOT EXISTS "sliderInterval" INTEGER DEFAULT 4;

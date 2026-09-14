-- AlterTable Product to add description
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "description" TEXT;


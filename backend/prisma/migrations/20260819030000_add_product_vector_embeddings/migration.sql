-- AlterTable Product to add embedding vector and isEmbedded flag
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "embedding" DOUBLE PRECISION[] DEFAULT ARRAY[]::DOUBLE PRECISION[];
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isEmbedded" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Product_tenantId_isSelling_isFeatured_idx" ON "Product"("tenantId", "isSelling", "isFeatured");

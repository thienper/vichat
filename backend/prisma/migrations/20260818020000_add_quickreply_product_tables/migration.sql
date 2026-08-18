-- Fix schema drift không liên quan tới P0 (Giao việc): các model QuickReply
-- (thêm ở commit 8eb16e5, tính năng "trả lời nhanh") và Product đã có trong
-- schema.prisma từ trước nhưng CHƯA từng có migration tương ứng — bảng thật
-- không tồn tại trong DB, khiến QuickReplyService/ProductService crash với lỗi
-- "The table public.QuickReply/Product does not exist in the current database."
--
-- Chỉ CREATE TABLE + index thuần additive, đối chiếu 1-1 với `prisma migrate diff`
-- so với schema.prisma hiện tại. KHÔNG động vào phần lệch kiểu cột trên
-- Tag/TagGroup/TagRule/CustomerTag hay cột "level" còn sót trên
-- StaffChannelAccess (rủi ro mất dữ liệu nếu drop) — để riêng, xử lý sau.

-- CreateTable
CREATE TABLE IF NOT EXISTS "QuickReply" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "shortcut" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'shop',
    "channelIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickReply_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "QuickReply_tenantId_idx" ON "QuickReply"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "QuickReply_tenantId_shortcut_key"
    ON "QuickReply"("tenantId", "shortcut");

-- CreateTable
CREATE TABLE IF NOT EXISTS "Product" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL DEFAULT 0,
    "originalPrice" INTEGER NOT NULL DEFAULT 0,
    "ownerAccount" TEXT NOT NULL DEFAULT 'Công ty',
    "imageCount" INTEGER NOT NULL DEFAULT 0,
    "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isSelling" BOOLEAN NOT NULL DEFAULT true,
    "sharingScope" TEXT NOT NULL DEFAULT 'company',
    "categoryGroup" TEXT,
    "unlockFeatures" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "customAttributes" JSONB,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Product_tenantId_idx" ON "Product"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Product_tenantId_code_key" ON "Product"("tenantId", "code");

-- ── Extend Package model cho admin billing UI ─────────────────────────────
-- Thêm các cột slug/description/sortOrder/isActive/badge/discount và 4 cột
-- giới hạn kênh + aiMonthlyQuota. Tất cả cột mới đều nullable hoặc có default
-- → migration an toàn, không cần backfill bắt buộc, không mất data.

-- 1. Thêm các cột mới trước (ADD COLUMN) để cột slug tồn tại trong bảng
ALTER TABLE "Package"
  ADD COLUMN IF NOT EXISTS "slug"        TEXT,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "sortOrder"   INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "isActive"    BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "badge"       TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS "discount6mPercent"  INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "discount12mPercent" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "maxFacebookAccounts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "maxTelegramAccounts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "maxTiktokAccounts"   INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "aiMonthlyQuota"      INTEGER NOT NULL DEFAULT 0;

-- 2. Backfill slug từ tên gói (regex replace) cho mọi row còn NULL
UPDATE "Package"
SET "slug" = lower(regexp_replace("name", '[^a-zA-Z0-9]+', '-', 'g'))
WHERE "slug" IS NULL;

-- 3. UNIQUE constraint cho slug (chạy sau khi backfill đã an toàn). Prisma sẽ
--    tự tạo index cùng tên; dùng IF NOT EXISTS để idempotent nếu re-run.
CREATE UNIQUE INDEX IF NOT EXISTS "Package_slug_key" ON "Package"("slug");

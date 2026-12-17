-- Giãn cách giữa 2 tin chuyển từ giá trị cố định sang khoảng ngẫu nhiên [min, max] (giây).
ALTER TABLE "AntiBanConfig" ADD COLUMN IF NOT EXISTS "maxIntervalSec" INTEGER NOT NULL DEFAULT 40;
ALTER TABLE "AntiBanConfig" ALTER COLUMN "minIntervalSec" SET DEFAULT 20;
-- Dữ liệu cũ: đảm bảo max >= min (giữ nguyên min đã cấu hình, max tối thiểu 40s)
UPDATE "AntiBanConfig" SET "maxIntervalSec" = GREATEST("minIntervalSec", 40);

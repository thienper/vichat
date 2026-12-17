-- Gỡ các cột Anti-ban chưa từng được áp dụng trong code (warm-up, burst,
-- duplicate, phone lookup, banner thresholds). Chỉ giữ: enabled, workHours*,
-- dailyCapOut, minIntervalSec.
ALTER TABLE "AntiBanConfig"
  DROP COLUMN IF EXISTS "warmUpDays",
  DROP COLUMN IF EXISTS "warmUpCapDays1to7",
  DROP COLUMN IF EXISTS "warmUpCapDays8to40",
  DROP COLUMN IF EXISTS "burstMaxMessages",
  DROP COLUMN IF EXISTS "burstSec",
  DROP COLUMN IF EXISTS "duplicateMaxCustomers",
  DROP COLUMN IF EXISTS "duplicateSec",
  DROP COLUMN IF EXISTS "phoneLookupMaxPer10Min",
  DROP COLUMN IF EXISTS "bannerBurstRed",
  DROP COLUMN IF EXISTS "bannerCapPercentRed",
  DROP COLUMN IF EXISTS "bannerCapPercentYellow";

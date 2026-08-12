-- Thêm cột activationExpiresAt rõ ràng trên User để không phụ thuộc vào updatedAt.
-- updatedAt bị bump bởi bất kỳ update nào (displayName/phone/...) nên không ổn định làm mốc TTL.
-- Cột mới chỉ được set/clear bởi invite / resendInvite / activate — chính xác và chống race.
--
-- Backfill an toàn: mọi user có activationToken (đang ở trạng thái pending) sẽ nhận TTL 72h
-- tính từ updatedAt (giá trị gần đúng tốt nhất có thể). User active hoặc null token thì để NULL.

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "activationExpiresAt" TIMESTAMP(3);

-- Backfill: tất cả user inactive + có activationToken → set expiresAt = updatedAt + 72h
UPDATE "User"
SET "activationExpiresAt" = "updatedAt" + INTERVAL '72 hours'
WHERE "isActive" = false
  AND "activationToken" IS NOT NULL
  AND "activationExpiresAt" IS NULL;

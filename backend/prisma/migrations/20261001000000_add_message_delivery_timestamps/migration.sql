-- Phase 2 (Webhook Production Architecture): Message delivery/read receipt timestamps.
-- Thêm 2 cột timestamp nullable để track khi nào platform xác nhận delivered/read,
-- và mở rộng enum MessageStatus thêm 'delivered' + 'read' cho 4-platform status pipeline
-- (FB/IG/Zalo/Telegram receipt handlers sẽ update các giá trị này).
--
-- Idempotent: chạy lại nhiều lần không lỗi (IF NOT EXISTS + ADD VALUE IF NOT EXISTS).
--
-- Lưu ý Postgres: ALTER TYPE ... ADD VALUE không thể chạy trong transaction cùng
-- với câu lệnh khác dùng enum đó (PG restriction). Tách thành 2 statements riêng,
-- mỗi cái tự commit khi chạy qua `prisma migrate deploy`.

-- 1. Mở rộng enum MessageStatus thêm 'delivered' và 'read'.
ALTER TYPE "MessageStatus" ADD VALUE IF NOT EXISTS 'delivered';
ALTER TYPE "MessageStatus" ADD VALUE IF NOT EXISTS 'read';

-- 2. Thêm 2 cột timestamp vào Message.
ALTER TABLE "Message"
  ADD COLUMN IF NOT EXISTS "deliveredAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "readAt" TIMESTAMP(3);

-- 3. Index mới cho query "tất cả message delivered chưa đọc" hoặc monitoring.
--    (Cho Phase 2 chưa dùng tới nhưng declare sẵn để tránh migration thêm lần nữa.)
CREATE INDEX IF NOT EXISTS "Message_tenantId_deliveredAt_idx"
  ON "Message"("tenantId", "deliveredAt");

CREATE INDEX IF NOT EXISTS "Message_tenantId_readAt_idx"
  ON "Message"("tenantId", "readAt");

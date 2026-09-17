-- Phase 1 (Webhook Production Architecture): MessageStatus outbox pattern.
-- Thêm cột `status` + `error` để InboxService.sendMessage ghi pending → enqueue →
-- worker update sent/failed. Hai index mới cho cleanup/monitoring query.
--
-- Idempotent: có thể chạy lại nhiều lần không lỗi (IF NOT EXISTS + DO blocks).

-- 1. Enum: 3 trạng thái cho outbound (inbound luôn 'sent').
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MessageStatus') THEN
    CREATE TYPE "MessageStatus" AS ENUM ('pending', 'sent', 'failed');
  END IF;
END
$$;

-- 2. Thêm 2 cột vào Message.
ALTER TABLE "Message"
  ADD COLUMN IF NOT EXISTS "status" "MessageStatus" NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "error" TEXT;

-- 3. Hai index mới (đã khai báo trong schema.prisma @@index).
CREATE INDEX IF NOT EXISTS "Message_tenantId_status_idx"
  ON "Message"("tenantId", "status");

CREATE INDEX IF NOT EXISTS "Message_status_createdAt_idx"
  ON "Message"("status", "createdAt");

-- 4. Backfill existing rows.
-- Tất cả rows hiện có trong DB đều đã được gửi/nhận xong trước khi Phase 1 triển khai
-- (Phase 1 chỉ thêm cột, không đổi write path cũ). Set 'sent' cho tất cả → tránh UI
-- hiển thị status='pending' giả mạo cho lịch sử chat cũ.
UPDATE "Message"
  SET "status" = 'sent'
  WHERE "status" = 'pending';

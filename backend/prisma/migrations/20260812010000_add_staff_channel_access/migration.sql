-- Per-Channel Access Control cho Staff & Manager (mở rộng RBAC scope).
-- Bảng join User ↔ Channel: user được cấp quyền mới thấy hội thoại/khách hàng
-- thuộc channel đó. Deny by default — KHÔNG seed backfill, admin phải cấp tay.
--
-- Lưu ý khi deploy lần đầu:
--   - Tất cả Staff/Manager hiện tại sẽ mất quyền truy cập channel cho đến khi
--     OrgAdmin mở trang /dashboard/settings/staff và cấp lại từng người.
--   - OrgAdmin KHÔNG bị ảnh hưởng (luôn full quyền, không cần row trong bảng này).

-- CreateTable
CREATE TABLE IF NOT EXISTS "StaffChannelAccess" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "grantedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffChannelAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "StaffChannelAccess_userId_channelId_key"
    ON "StaffChannelAccess"("userId", "channelId");

CREATE INDEX IF NOT EXISTS "StaffChannelAccess_userId_idx"
    ON "StaffChannelAccess"("userId");

CREATE INDEX IF NOT EXISTS "StaffChannelAccess_channelId_idx"
    ON "StaffChannelAccess"("channelId");

CREATE INDEX IF NOT EXISTS "StaffChannelAccess_tenantId_idx"
    ON "StaffChannelAccess"("tenantId");

-- AddForeignKey
ALTER TABLE "StaffChannelAccess"
    ADD CONSTRAINT "StaffChannelAccess_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StaffChannelAccess"
    ADD CONSTRAINT "StaffChannelAccess_channelId_fkey"
    FOREIGN KEY ("channelId") REFERENCES "Channel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

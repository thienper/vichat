-- Fix: chặn duplicate Customer/Conversation ở tầng DB.
--
-- Trước đây receiveInboundMessage() (backend/src/modules/inbox/inbox.service.ts) dùng
-- pattern findFirst() rồi mới create() nếu chưa có, cho cả Customer và Conversation.
-- Đây là race condition kinh điển: 2 tin nhắn đến gần như đồng thời cho cùng 1
-- khách/hội thoại MỚI có thể cùng thấy "chưa tồn tại" và cùng tạo mới → sinh ra 2 row
-- trùng nhau cho cùng 1 người/thread (khách bị tách lịch sử, hội thoại bị nhân đôi
-- trong danh sách inbox).
--
-- Code đã được sửa để bắt lỗi unique-violation (P2002) từ 2 index này và tự fetch lại
-- row của request thắng cuộc trong race thay vì tạo trùng — xem receiveInboundMessage().
--
-- ⚠️ QUAN TRỌNG trước khi chạy migration này trên môi trường ĐÃ CÓ dữ liệu thật:
-- Nếu DB hiện tại đã tồn tại duplicate rows (do race condition xảy ra trước khi có fix
-- này), lệnh CREATE UNIQUE INDEX bên dưới sẽ FAIL — đây là hành vi có chủ đích, KHÔNG
-- tự động xóa hay merge dữ liệu thay bạn. Hãy:
--   1. Chạy `npx ts-node scripts/check-duplicate-customers-conversations.ts` để liệt kê
--      các nhóm Customer/Conversation trùng nhau (nếu có).
--   2. Nếu có duplicate: merge thủ công (chuyển Conversation/Message/Tag về 1 customer
--      hoặc 1 conversation duy nhất, xóa row thừa) trước khi chạy lại migration này.
--   3. Nếu không có duplicate: migration chạy bình thường, không ảnh hưởng dữ liệu.

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Customer_tenantId_platform_remoteId_key"
    ON "Customer"("tenantId", "platform", "remoteId");

CREATE UNIQUE INDEX IF NOT EXISTS "Conversation_tenantId_channelId_remoteId_key"
    ON "Conversation"("tenantId", "channelId", "remoteId");

-- Biến thể tin nhắn do AI sinh ra (chống spam do gửi hàng loạt nội dung giống hệt nhau).
-- Follow-up lưu biến thể ngay trong từng phần tử của FollowUpRule.steps (steps[].variants)
-- nên không cần thêm cột.
ALTER TABLE "BroadcastCampaign" ADD COLUMN IF NOT EXISTS "messageVariants" JSONB;
ALTER TABLE "BirthdayConfig" ADD COLUMN IF NOT EXISTS "messageVariants" JSONB;

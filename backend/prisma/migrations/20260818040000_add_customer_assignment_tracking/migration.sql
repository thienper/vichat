-- "Giao việc" (theo dõi khách hàng đã giao cho từng nhân viên, đã xem/chưa xem):
-- thêm 2 cột trên Customer. Additive only.

-- AlterTable
ALTER TABLE "Customer"
    ADD COLUMN IF NOT EXISTS "assignedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "assignmentViewedAt" TIMESTAMP(3);

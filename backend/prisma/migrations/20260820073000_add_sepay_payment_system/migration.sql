-- ── Tenant: thêm hasUsedTrial ──
ALTER TABLE "Tenant" ADD COLUMN "hasUsedTrial" BOOLEAN NOT NULL DEFAULT false;

-- ── PaymentOrder: thêm cột Sepay ──
-- Xóa existing data nếu có (dev environment only)
DELETE FROM "PaymentOrder" WHERE true;

ALTER TABLE "PaymentOrder" ADD COLUMN "userId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PaymentOrder" ADD COLUMN "orderCode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PaymentOrder" ADD COLUMN "sepayTxnId" TEXT;
ALTER TABLE "PaymentOrder" ADD COLUMN "expiresAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "PaymentOrder" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'new';
ALTER TABLE "PaymentOrder" ADD COLUMN "metadata" JSONB;
ALTER TABLE "PaymentOrder" ALTER COLUMN "months" SET DEFAULT 1;
ALTER TABLE "PaymentOrder" ALTER COLUMN "method" SET DEFAULT 'sepay_vietqr';

-- Indexes
CREATE UNIQUE INDEX "PaymentOrder_orderCode_key" ON "PaymentOrder"("orderCode");
CREATE INDEX "PaymentOrder_orderCode_idx" ON "PaymentOrder"("orderCode");
CREATE INDEX "PaymentOrder_status_expiresAt_idx" ON "PaymentOrder"("status", "expiresAt");

-- ── Subscription ──
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "packageId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Subscription_tenantId_status_idx" ON "Subscription"("tenantId", "status");
CREATE INDEX "Subscription_endDate_idx" ON "Subscription"("endDate");

ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

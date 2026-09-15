-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "forcedPackageId" INTEGER;
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "forcedType" TEXT;
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "forcedUntil" TIMESTAMP(3);
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "forcedAt" TIMESTAMP(3);
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "forcedReason" TEXT;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Tenant_forcedPackageId_fkey'
  ) THEN
    ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_forcedPackageId_fkey" FOREIGN KEY ("forcedPackageId") REFERENCES "Package"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

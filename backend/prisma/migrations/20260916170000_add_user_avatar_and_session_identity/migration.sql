-- Store the owned R2 object key separately from the public URL. This allows
-- the application to delete only files it created when an avatar is replaced
-- or removed.
ALTER TABLE "User" ADD COLUMN "avatarKey" TEXT;

-- Refresh tokens rotate frequently. A stable session ID keeps the device
-- history readable while retaining the existing token-reuse protection.
ALTER TABLE "RefreshToken" ADD COLUMN "sessionId" TEXT;
UPDATE "RefreshToken" SET "sessionId" = "id" WHERE "sessionId" IS NULL;
ALTER TABLE "RefreshToken" ALTER COLUMN "sessionId" SET NOT NULL;
CREATE INDEX "RefreshToken_userId_sessionId_idx" ON "RefreshToken"("userId", "sessionId");

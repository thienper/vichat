-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "isResolved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "resolvedAt" TIMESTAMP(3),
ADD COLUMN "resolvedBy" TEXT;

-- CreateIndex
CREATE INDEX "Conversation_tenantId_isResolved_idx" ON "Conversation"("tenantId", "isResolved");

-- AlterTable
ALTER TABLE "FollowUpRule" ADD COLUMN "excludeTagIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

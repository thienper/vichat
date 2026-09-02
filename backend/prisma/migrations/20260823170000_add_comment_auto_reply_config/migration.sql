-- CreateTable
CREATE TABLE IF NOT EXISTS "CommentAutoReplyConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publicReply" TEXT NOT NULL DEFAULT '',
    "privateReply" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommentAutoReplyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "CommentAutoReplyConfig_channelId_key" ON "CommentAutoReplyConfig"("channelId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CommentAutoReplyConfig_tenantId_platform_idx" ON "CommentAutoReplyConfig"("tenantId", "platform");

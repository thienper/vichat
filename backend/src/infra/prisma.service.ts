import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private static schemaEnsured = false;

  async onModuleInit() {
    await this.$connect();
    if (!PrismaService.schemaEnsured) {
      PrismaService.schemaEnsured = true;
      await this.ensureSchema();
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Tự động kiểm tra & tạo đầy đủ các bảng và thuộc tính mới khi khởi động backend
   * Tránh trường hợp Supabase pooler bỏ qua DDL làm phát sinh lỗi HTTP 500
   */
  private async ensureSchema() {
    try {
      // 1. Kiểm tra & tạo bảng ScheduledMessage
      await this.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "ScheduledMessage" (
          "id" TEXT NOT NULL,
          "tenantId" TEXT NOT NULL,
          "conversationId" TEXT NOT NULL,
          "userId" TEXT,
          "text" TEXT,
          "mediaUrl" TEXT,
          "scheduledAt" TIMESTAMP(3) NOT NULL,
          "repeatType" TEXT NOT NULL DEFAULT 'ONCE',
          "status" TEXT NOT NULL DEFAULT 'PENDING',
          "lastSentAt" TIMESTAMP(3),
          "failureReason" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "ScheduledMessage_pkey" PRIMARY KEY ("id")
        );
      `);

      await this.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ScheduledMessage_tenantId_conversationId_idx" ON "ScheduledMessage"("tenantId", "conversationId");`);
      await this.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ScheduledMessage_status_scheduledAt_idx" ON "ScheduledMessage"("status", "scheduledAt");`);

      // 2. Kiểm tra & thêm các cột mới cho bảng Message
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "isPinned" BOOLEAN NOT NULL DEFAULT false;`);
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "isRevoked" BOOLEAN NOT NULL DEFAULT false;`);
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "reactions" JSONB;`);
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "replyToId" TEXT;`);
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "forwardedFromId" TEXT;`);
      await this.$executeRawUnsafe(`ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "metadata" JSONB;`);

      // 3. Bảng WebhookEvent (HIGH #1 idempotency) — auto-create nếu migration
      //    chưa chạy. Unique (platform, externalId) chống duplicate webhook events.
      await this.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "WebhookEvent" (
          "id" TEXT NOT NULL,
          "tenantId" TEXT NOT NULL,
          "channelId" TEXT,
          "platform" TEXT NOT NULL,
          "externalId" TEXT NOT NULL,
          "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
        );
      `);
      await this.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "WebhookEvent_platform_externalId_key"
        ON "WebhookEvent"("platform", "externalId");
      `);
      await this.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "WebhookEvent_tenantId_idx" ON "WebhookEvent"("tenantId");`);
      await this.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "WebhookEvent_receivedAt_idx" ON "WebhookEvent"("receivedAt");`);

      this.logger.log('✓ Tự động kiểm tra và đồng bộ cấu trúc bảng Database hoàn tất.');
    } catch (err: any) {
      this.logger.warn(`Auto schema check warning: ${err?.message || err}`);
    }
  }
}

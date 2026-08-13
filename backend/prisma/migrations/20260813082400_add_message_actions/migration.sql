-- AlterTable: Add message action fields (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Message' AND column_name = 'isPinned') THEN
    ALTER TABLE "Message" ADD COLUMN "isPinned" BOOLEAN NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Message' AND column_name = 'reactions') THEN
    ALTER TABLE "Message" ADD COLUMN "reactions" JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Message' AND column_name = 'replyToId') THEN
    ALTER TABLE "Message" ADD COLUMN "replyToId" TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Message' AND column_name = 'forwardedFromId') THEN
    ALTER TABLE "Message" ADD COLUMN "forwardedFromId" TEXT;
  END IF;
END $$;

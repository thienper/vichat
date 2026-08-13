export class ScheduledMessageResponseDto {
  id: string;
  tenantId: string;
  conversationId: string;
  userId?: string | null;
  text?: string | null;
  mediaUrl?: string | null;
  scheduledAt: Date;
  repeatType: string;
  status: string;
  lastSentAt?: Date | null;
  failureReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

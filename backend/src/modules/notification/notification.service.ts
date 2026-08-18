import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { InboxGateway } from '../inbox/inbox.gateway';

/**
 * Thông báo realtime cho từng user (qua room `user:{userId}` của InboxGateway).
 * InboxGateway chỉ là lớp vận chuyển (emit socket) — service này quyết định
 * "báo ai, về việc gì".
 */
@Injectable()
export class NotificationService {
  constructor(
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  /**
   * Báo cho 1 nhân viên rằng họ vừa được giao 1 cuộc hội thoại — kèm lý do
   * (nếu có) để họ biết ngay vì sao mà không phải hỏi lại người chuyển.
   */
  notifyConversationAssigned(
    tenantId: string,
    toUserId: string,
    payload: { conversationId: string; assignedBy: string; assignedByRole?: string; reason?: string | null },
  ): void {
    this.inboxGateway.emitToUser(toUserId, 'conversation_assigned', {
      tenantId,
      conversationId: payload.conversationId,
      assignedBy: payload.assignedBy,
      assignedByRole: payload.assignedByRole ?? null,
      reason: payload.reason ?? null,
    });
  }
}

export class AssignmentHistoryResponseDto {
  id: string;
  action: 'ASSIGN' | 'REASSIGN' | 'SELF_CLAIM' | 'UNASSIGN' | 'AUTO_UNASSIGN' | string;
  fromUserId: string | null;
  fromUserName?: string | null;
  toUserId: string | null;
  toUserName?: string | null;
  actorId: string;
  actorName?: string | null;
  reason: string | null;
  createdAt: Date | string;
}


import { ForbiddenException, Inject, Injectable, Logger, forwardRef } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../infra/prisma.service';
import { InboxGateway } from '../inbox/inbox.gateway';
import { ActorScope } from '../staff/staff-scope';

export interface SlaConfig {
  enabled: boolean;
  /** Số phút cho phép trước khi coi là vi phạm SLA phản hồi đầu tiên. */
  firstResponseMinutes: number;
}

const SETTING_KEY = 'sla_config';

const DEFAULT_CONFIG: SlaConfig = {
  enabled: false,
  firstResponseMinutes: 15,
};

/**
 * P2 (SLA tracking + escalate) — đo thời gian phản hồi đầu tiên: tính từ lúc
 * hội thoại được GÁN cho ai đó (không phải từ lúc khách nhắn) tới lúc nhân
 * viên đó gửi tin đầu tiên. Không có Team nên vi phạm SLA được báo chung cho
 * toàn bộ orgadmin/manager trong tenant.
 */
@Injectable()
export class SlaService {
  private readonly logger = new Logger(SlaService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  async getConfig(tenantId: string): Promise<SlaConfig> {
    const row = await this.prisma.tenantSetting.findUnique({
      where: { tenantId_key: { tenantId, key: SETTING_KEY } },
    });
    if (!row) return DEFAULT_CONFIG;
    try {
      return { ...DEFAULT_CONFIG, ...JSON.parse(row.value) };
    } catch {
      return DEFAULT_CONFIG;
    }
  }

  async updateConfig(
    tenantId: string,
    actor: ActorScope,
    patch: Partial<SlaConfig>,
  ): Promise<SlaConfig> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Chủ doanh nghiệp / Quản lý mới cấu hình SLA');
    }
    const current = await this.getConfig(tenantId);
    const next = { ...current, ...patch };

    await this.prisma.tenantSetting.upsert({
      where: { tenantId_key: { tenantId, key: SETTING_KEY } },
      update: { value: JSON.stringify(next) },
      create: { tenantId, key: SETTING_KEY, value: JSON.stringify(next) },
    });

    return next;
  }

  /** null nếu SLA chưa bật cho tenant này — caller không set firstResponseDueAt. */
  async computeFirstResponseDueAt(tenantId: string, from: Date = new Date()): Promise<Date | null> {
    const config = await this.getConfig(tenantId);
    if (!config.enabled) return null;
    return new Date(from.getTime() + config.firstResponseMinutes * 60 * 1000);
  }

  /**
   * Quét mọi hội thoại đã quá hạn phản hồi đầu tiên mà chưa ai trả lời, báo 1
   * lần cho quản lý (slaEscalatedAt chặn báo lặp lại mỗi lần cron chạy).
   */
  @Cron('*/1 * * * *')
  async checkFirstResponseBreaches(): Promise<void> {
    const now = new Date();
    const overdue = await this.prisma.conversation.findMany({
      where: {
        isDeleted: false,
        firstResponseDueAt: { lt: now },
        firstRespondedAt: null,
        slaEscalatedAt: null,
      },
      select: { id: true, tenantId: true, assignedUserId: true, firstResponseDueAt: true },
      take: 200, // an toàn: tránh 1 lần cron xử lý quá nhiều nếu có sự cố kéo dài
    });

    if (overdue.length === 0) return;

    const ids = overdue.map((c) => c.id);
    await this.prisma.conversation.updateMany({
      where: { id: { in: ids } },
      data: { slaEscalatedAt: now },
    });

    for (const conv of overdue) {
      this.inboxGateway.emitUnassignedAlert(conv.tenantId, {
        conversationId: conv.id,
        reason: 'sla_first_response_breached',
        assignedUserId: conv.assignedUserId,
      });
      this.inboxGateway.emitConversationUpdated(conv.tenantId, {
        id: conv.id,
        slaEscalatedAt: now.toISOString(),
      });
    }

    this.logger.warn(`SLA: ${overdue.length} hội thoại vi phạm phản hồi đầu tiên, đã báo quản lý.`);
  }
}

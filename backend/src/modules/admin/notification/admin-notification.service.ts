import { Injectable, NotFoundException, Logger, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

export interface CreateSystemNotificationParams {
  title: string;
  content: string;
  type?: string; // info, warning, critical, success
  targetType?: string; // all, specific_tenants, by_package
  targetFilter?: Record<string, unknown>;
  displayType?: string; // bell, banner, popup
  linkUrl?: string;
  isActive?: boolean;
  expiresAt?: string;
}

@Injectable()
export class AdminNotificationService {
  private readonly logger = new Logger(AdminNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  async listNotifications(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.systemNotification.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.systemNotification.count(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createNotification(
    dto: CreateSystemNotificationParams,
    adminId: string,
    adminEmail?: string,
  ) {
    const notif = await this.prisma.systemNotification.create({
      data: {
        title: dto.title,
        content: dto.content,
        type: dto.type ?? 'info',
        targetType: dto.targetType ?? 'all',
        targetFilter: dto.targetFilter ? (dto.targetFilter as object) : undefined,
        displayType: dto.displayType ?? 'bell',
        linkUrl: dto.linkUrl ?? null,
        isActive: dto.isActive ?? true,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdBy: adminId,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_SYSTEM_NOTIFICATION',
      entityType: 'system_notification',
      entityId: notif.id,
      newValue: notif as unknown as Record<string, unknown>,
    });

    // Phát socket realtime tới client
    this.inboxGateway.emitSystemNotification(
      notif as unknown as Record<string, unknown>,
      dto.targetType === 'specific_tenants' ? (dto.targetFilter as any)?.tenantIds?.[0] : undefined,
    );

    return notif;
  }

  async deleteNotification(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.systemNotification.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy thông báo với ID: ${id}`);
    }

    await this.prisma.systemNotification.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_SYSTEM_NOTIFICATION',
      entityType: 'system_notification',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa thông báo hệ thống thành công' };
  }

  // ── Client Facing Resolution ──
  async getActiveNotifications(tenantId?: string) {
    const now = new Date();

    const notifications = await this.prisma.systemNotification.findMany({
      where: {
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gte: now } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return notifications.filter((n) => {
      if (n.targetType === 'all') return true;
      if (n.targetType === 'specific_tenants' && tenantId) {
        const filter = n.targetFilter as { tenantIds?: string[] } | null;
        return filter?.tenantIds?.includes(tenantId);
      }
      return true;
    });
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';

export interface CreateAuditLogParams {
  adminId: string;
  adminEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AdminAuditLogService {
  private readonly logger = new Logger(AdminAuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(params: CreateAuditLogParams): Promise<void> {
    try {
      await this.prisma.adminAuditLog.create({
        data: {
          adminId: params.adminId,
          adminEmail: params.adminEmail ?? null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId ?? null,
          oldValue: params.oldValue ? (params.oldValue as object) : undefined,
          newValue: params.newValue ? (params.newValue as object) : undefined,
          ipAddress: params.ipAddress ?? null,
          userAgent: params.userAgent ?? null,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to record admin audit log: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async getLogs(page = 1, limit = 50, action?: string, entityType?: string) {
    const skip = (page - 1) * limit;
    const where = {
      ...(action ? { action } : {}),
      ...(entityType ? { entityType } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.adminAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.adminAuditLog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}

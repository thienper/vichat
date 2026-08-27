import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

@Injectable()
export class AdminSystemService {
  private readonly logger = new Logger(AdminSystemService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  async listConfigs(category?: string) {
    const where = category ? { category } : {};
    return this.prisma.systemConfig.findMany({
      where,
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
  }

  async setConfig(
    key: string,
    value: string,
    category = 'general',
    label?: string,
    isSecret = false,
    adminId?: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.systemConfig.findUnique({ where: { key } });

    const updated = await this.prisma.systemConfig.upsert({
      where: { key },
      update: {
        value,
        category,
        label,
        isSecret,
        updatedBy: adminId,
      },
      create: {
        key,
        value,
        category,
        label,
        isSecret,
        updatedBy: adminId,
      },
    });

    if (adminId) {
      await this.auditLogService.log({
        adminId,
        adminEmail,
        action: 'UPDATE_SYSTEM_CONFIG',
        entityType: 'system_config',
        entityId: key,
        oldValue: existing ? { key, value: isSecret ? '***' : existing.value } : null,
        newValue: { key, value: isSecret ? '***' : value },
      });
    }

    return updated;
  }

  async getHealth() {
    const uptimeSeconds = process.uptime();
    const memoryUsage = process.memoryUsage();

    let dbOk = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch {
      dbOk = false;
    }

    return {
      status: dbOk ? 'healthy' : 'degraded',
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(uptimeSeconds),
      memory: {
        rssMb: Number((memoryUsage.rss / 1024 / 1024).toFixed(2)),
        heapUsedMb: Number((memoryUsage.heapUsed / 1024 / 1024).toFixed(2)),
        heapTotalMb: Number((memoryUsage.heapTotal / 1024 / 1024).toFixed(2)),
      },
      database: dbOk ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    };
  }
}

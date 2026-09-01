import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { AdminAuditLogService } from './admin-audit-log.service';

@Controller('admin/audit-logs')
@UseGuards(SuperAdminGuard)
export class AdminAuditLogController {
  constructor(private readonly auditLogService: AdminAuditLogService) {}

  @Get()
  async getLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
  ) {
    return this.auditLogService.getLogs(
      resolvePage(page),
      resolveLimit(limit, 50),
      action,
      entityType,
    );
  }
}

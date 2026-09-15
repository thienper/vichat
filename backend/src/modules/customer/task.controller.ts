import { Controller, Get, Req, ForbiddenException } from '@nestjs/common';
import { Request } from 'express';
import { CustomerService } from './customer.service';
import { PrismaService } from '../../infra/prisma.service';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * "Giao việc" — tổng quan khách hàng đã giao cho từng nhân viên (đã xem/chưa
 * xem). Route riêng `/task` (khác `/customer`) để khớp đúng menu sidebar.
 */
@Controller('task')
@RequireFeature('taskAssignment')
export class TaskController {
  constructor(
    private readonly customerService: CustomerService,
    private readonly prisma: PrismaService,
  ) {}

  private async getAuthInfo(req: Request): Promise<{ tenantId: string; userId: string }> {
    const user = (req as any).user;
    let tenantId = user?.tenantId;
    let userId = user?.id || 'admin-user';

    if (!tenantId) {
      const authHeader = req.headers?.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.substring(7);
          const parts = token.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
            if (payload?.tenantId) tenantId = payload.tenantId;
            if (payload?.sub) userId = payload.sub;
          }
        } catch {}
      }
    }

    if (!tenantId) {
      const firstTenant = await this.prisma.tenant.findFirst();
      tenantId = firstTenant ? firstTenant.id : 'default-tenant';
    }

    return { tenantId, userId };
  }

  /**
   * GET /api/v1/task/assigned
   * Chỉ orgadmin/manager — CustomerService.getAssignedTasksOverview() tự chặn role khác.
   */
  @Get('assigned')
  async getAssignedTasks(@Req() req: Request) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    return this.customerService.getAssignedTasksOverview(tenantId, actor);
  }
}

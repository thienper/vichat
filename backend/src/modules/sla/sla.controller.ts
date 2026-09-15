import { Body, Controller, ForbiddenException, Get, Put, Req } from '@nestjs/common';
import { Request } from 'express';
import { SlaService } from './sla.service';
import { UpdateSlaDto } from './dto/update-sla.dto';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * P2 (SLA tracking + escalate) — ngưỡng thời gian phản hồi đầu tiên, dùng
 * chung cho toàn tenant.
 */
@Controller('sla')
@RequireFeature('sla')
export class SlaController {
  constructor(private readonly slaService: SlaService) {}

  private getActor(req: Request) {
    const user = (req as any).user;
    if (!user?.id || !user?.tenantId || !user?.role) return null;
    return {
      id: user.id as string,
      tenantId: user.tenantId as string,
      role: user.role as 'orgadmin' | 'manager' | 'staff',
    };
  }

  /** GET /api/v1/sla — mọi role đọc được. */
  @Get()
  async getConfig(@Req() req: Request) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.slaService.getConfig(actor.tenantId);
  }

  /** PUT /api/v1/sla — chỉ OrgAdmin (SlaService tự chặn role khác). */
  @Put()
  async updateConfig(@Req() req: Request, @Body() dto: UpdateSlaDto) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.slaService.updateConfig(actor.tenantId, actor, dto);
  }
}

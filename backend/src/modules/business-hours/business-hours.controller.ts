import { Body, Controller, ForbiddenException, Get, Put, Req } from '@nestjs/common';
import { Request } from 'express';
import { BusinessHoursService } from './business-hours.service';
import { UpdateBusinessHoursDto } from './dto/update-business-hours.dto';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * P2 (Ca làm việc / Giờ hành chính) — 1 khung giờ dùng chung cho toàn tenant.
 */
@Controller('business-hours')
@RequireFeature('businessHours')
export class BusinessHoursController {
  constructor(private readonly businessHoursService: BusinessHoursService) {}

  private getActor(req: Request) {
    const user = (req as any).user;
    if (!user?.id || !user?.tenantId || !user?.role) return null;
    return {
      id: user.id as string,
      tenantId: user.tenantId as string,
      role: user.role as 'orgadmin' | 'manager' | 'staff',
    };
  }

  /**
   * GET /api/v1/business-hours
   * Mọi role đã đăng nhập đọc được — không nhạy cảm, cần để FE hiện trạng thái
   * "trong/ngoài giờ" cho bất kỳ ai.
   */
  @Get()
  async getConfig(@Req() req: Request) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.businessHoursService.getConfig(actor.tenantId);
  }

  /**
   * PUT /api/v1/business-hours
   * Chỉ OrgAdmin — BusinessHoursService tự chặn role khác.
   */
  @Put()
  async updateConfig(@Req() req: Request, @Body() dto: UpdateBusinessHoursDto) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.businessHoursService.updateConfig(actor.tenantId, actor, dto);
  }
}

import { Controller, Get, HttpCode, HttpStatus, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Roles } from '../staff/staff-roles.decorator';
import { StaffRolesGuard } from '../staff/staff-roles.guard';
import { PerformanceQueryDto, StaffIdParamDto } from './dto/performance-query.dto';
import {
  StaffPerformanceDetail,
  StaffPerformanceService,
  StaffPerformanceSummary,
} from './staff-performance.service';

interface AuthUser {
  id: string;
  tenantId: string;
  role: string;
}

/**
 * Theo dõi tiến độ & tính công nhân viên — CHỈ chủ doanh nghiệp (orgadmin).
 */
@Controller('staff-performance')
@UseGuards(StaffRolesGuard)
@Roles('orgadmin')
export class StaffPerformanceController {
  constructor(private readonly service: StaffPerformanceService) {}

  /** GET /api/v1/staff-performance?preset=today|7d|month|custom&startDate=&endDate= */
  @Get()
  @HttpCode(HttpStatus.OK)
  getSummary(
    @CurrentUser() user: AuthUser,
    @Query() query: PerformanceQueryDto,
  ): Promise<StaffPerformanceSummary> {
    return this.service.getSummary(user.tenantId, query);
  }

  /** GET /api/v1/staff-performance/:staffId/customers — khách NV chăm sóc + đơn hàng */
  @Get(':staffId/customers')
  @HttpCode(HttpStatus.OK)
  getStaffCustomers(
    @CurrentUser() user: AuthUser,
    @Param() params: StaffIdParamDto,
    @Query() query: PerformanceQueryDto,
  ): Promise<StaffPerformanceDetail> {
    return this.service.getStaffDetail(user.tenantId, params.staffId, query);
  }
}

import { Module } from '@nestjs/common';
import { StaffRolesGuard } from '../staff/staff-roles.guard';
import { StaffPerformanceController } from './staff-performance.controller';
import { StaffPerformanceService } from './staff-performance.service';

/** Theo dõi tiến độ làm việc & tính công/hoa hồng nhân viên (chỉ chủ doanh nghiệp). */
@Module({
  controllers: [StaffPerformanceController],
  providers: [StaffPerformanceService, StaffRolesGuard],
  exports: [StaffPerformanceService],
})
export class StaffPerformanceModule {}

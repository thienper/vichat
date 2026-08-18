import { Module } from '@nestjs/common';
import { BusinessHoursController } from './business-hours.controller';
import { BusinessHoursService } from './business-hours.service';
import { PrismaService } from '../../infra/prisma.service';

/**
 * P2 (Ca làm việc / Giờ hành chính) — cấu hình giờ hành chính chung cho
 * tenant, dùng để auto-reply ngoài giờ và chặn auto-assignment (P1) khi
 * ngoài giờ làm việc.
 */
@Module({
  controllers: [BusinessHoursController],
  providers: [BusinessHoursService, PrismaService],
  exports: [BusinessHoursService],
})
export class BusinessHoursModule {}

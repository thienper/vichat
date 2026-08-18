import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../../infra/prisma.service';
import { MailerService } from '../../infra/mailer.service';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { StaffRolesGuard } from './staff-roles.guard';
import { StaffRateLimitGuard } from './staff-rate-limit.guard';
import { InboxModule } from '../inbox/inbox.module';

/**
 * Module Quản lý & Phân công Nhân viên.
 *
 * Implements các business rules BR-01..BR-04 trong docs/STAFF_MODULE_SPEC.md:
 * - BR-01: Không có endpoint công khai cho CRUD — chỉ OrgAdmin/Manager trong dashboard.
 *         (Ngoại lệ: activate-info + activate là public cho flow invite qua email.)
 * - BR-02: Mọi query trong StaffService đều filter theo tenantId.
 * - BR-03: Quota Package.maxStaff được kiểm tra trước khi tạo.
 * - BR-04: StaffRolesGuard + StaffService.assertCanManage*() kiểm soát RBAC.
 */
@Module({
  imports: [ConfigModule, forwardRef(() => InboxModule)],
  controllers: [StaffController],
  providers: [StaffService, StaffRolesGuard, StaffRateLimitGuard, PrismaService, MailerService],
  exports: [StaffService],
})
export class StaffModule {}

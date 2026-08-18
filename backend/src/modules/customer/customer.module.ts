import { Module, forwardRef } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { TaskController } from './task.controller';
import { CustomerService } from './customer.service';
import { PrismaService } from '../../infra/prisma.service';
import { StaffModule } from '../staff/staff.module';
import { TagModule } from '../tag/tag.module';

/**
 * CRM: khách hàng, pipeline, ghi chú, nhãn.
 * TaskController ("Giao việc" — theo dõi khách đã giao cho từng nhân viên)
 * sống chung module vì toàn bộ dữ liệu bắt nguồn từ Customer.
 */
@Module({
  imports: [StaffModule, forwardRef(() => TagModule)],
  controllers: [CustomerController, TaskController],
  providers: [CustomerService, PrismaService],
  exports: [CustomerService],
})
export class CustomerModule {}

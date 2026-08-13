import { Module, forwardRef } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';
import { PrismaService } from '../../infra/prisma.service';
import { StaffModule } from '../staff/staff.module';
import { TagModule } from '../tag/tag.module';

/**
 * CRM: khách hàng, pipeline, ghi chú, nhãn
 */
@Module({
  imports: [StaffModule, forwardRef(() => TagModule)],
  controllers: [CustomerController],
  providers: [CustomerService, PrismaService],
  exports: [CustomerService],
})
export class CustomerModule {}

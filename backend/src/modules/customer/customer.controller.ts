import { Controller } from '@nestjs/common';
import { CustomerService } from './customer.service';

/**
 * CRM: khách hàng, pipeline, ghi chú, nhãn
 */
@Controller('customer')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  // TODO: Implement endpoints
}

import { Controller } from '@nestjs/common';
import { TenantService } from './tenant.service';

/**
 * Multi-tenant, gói dịch vụ, billing
 */
@Controller('tenant')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  // TODO: Implement endpoints
}

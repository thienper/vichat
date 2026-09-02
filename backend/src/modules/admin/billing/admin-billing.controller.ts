import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminBillingService } from './admin-billing.service';

@Controller('admin/billing')
@UseGuards(SuperAdminGuard)
export class AdminBillingController {
  constructor(private readonly billingService: AdminBillingService) {}

  @Get('packages')
  async listPackages() {
    return this.billingService.listPackages();
  }

  @Patch('packages/:id')
  async updatePackage(
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      priceMonthly?: number;
      maxZaloAccounts?: number;
      maxStaff?: number;
      featureFlags?: Record<string, unknown>;
    },
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.updatePackage(parseInt(id, 10), body, adminId, adminEmail);
  }

  @Get('orders')
  async listOrders(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('orderCode') orderCode?: string,
  ) {
    return this.billingService.listOrders(
      resolvePage(page),
      resolveLimit(limit, 20),
      status,
      orderCode,
    );
  }

  @Post('orders/:id/confirm')
  async manualConfirmOrder(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.manualConfirmOrder(id, adminId, adminEmail);
  }
}

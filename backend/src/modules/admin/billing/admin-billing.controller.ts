import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { AdminBillingService } from './admin-billing.service';
import { CreatePackageDto, UpdatePackageDto } from './dto/create-package.dto';
import { CancelOrderDto, ListOrdersDto } from './dto/list-orders.dto';
import { QueryBillingStatsDto } from './dto/query-billing-stats.dto';

@Controller('admin/billing')
@UseGuards(SuperAdminGuard)
export class AdminBillingController {
  constructor(private readonly billingService: AdminBillingService) {}

  // ── PACKAGES ──────────────────────────────────────────

  @Get('packages')
  listPackages() {
    return this.billingService.listPackages();
  }

  @Post('packages')
  createPackage(
    @Body() body: CreatePackageDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.createPackage(body, adminId, adminEmail);
  }

  @Patch('packages/:id')
  updatePackage(
    @Param('id') id: string,
    @Body() body: UpdatePackageDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.updatePackage(parseInt(id, 10), body, adminId, adminEmail);
  }

  @Delete('packages/:id')
  disablePackage(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.disablePackage(parseInt(id, 10), adminId, adminEmail);
  }

  @Get('packages/:id/tenants')
  getPackageTenants(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.billingService.getPackageTenants(
      parseInt(id, 10),
      resolvePage(page),
      resolveLimit(limit, 20),
    );
  }

  /**
   * Trả metadata của toàn bộ feature flag & quota trong registry.
   * Admin UI dùng để render form động — khi dev thêm entry mới vào
   * `feature-registry.ts` phía backend, FE tự render field tương ứng.
   */
  @Get('package-registry')
  getPackageRegistry() {
    return this.billingService.getPackageRegistry();
  }

  // ── STATS ─────────────────────────────────────────────

  @Get('stats')
  getStats(@Query() query: QueryBillingStatsDto) {
    return this.billingService.getStats(query);
  }

  // ── PAYMENT ORDERS ────────────────────────────────────

  @Get('orders')
  listOrders(@Query() query: ListOrdersDto) {
    return this.billingService.listOrders(query);
  }

  @Get('orders/:id')
  getOrderDetail(@Param('id') id: string) {
    return this.billingService.getOrderDetail(id);
  }

  @Post('orders/:id/confirm')
  manualConfirmOrder(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.manualConfirmOrder(id, adminId, adminEmail);
  }

  @Post('orders/:id/cancel')
  cancelOrder(
    @Param('id') id: string,
    @Body() body: CancelOrderDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.billingService.cancelOrder(id, body, adminId, adminEmail);
  }
}

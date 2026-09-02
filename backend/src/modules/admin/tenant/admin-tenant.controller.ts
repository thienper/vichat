import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminTenantService, CreateAdminTenantDto } from './admin-tenant.service';
import { UpdateTenantDto, ChangeTenantPackageDto, ExtendSubscriptionDto } from './dto/update-tenant.dto';

@Controller('admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminTenantController {
  constructor(private readonly tenantService: AdminTenantService) {}

  @Get()
  async listTenants(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('packageId') packageId?: string,
    @Query('isActive') isActive?: string,
  ) {
    const parsedPkgId = packageId ? parseInt(packageId, 10) : undefined;
    const pkgId = Number.isFinite(parsedPkgId as number) ? parsedPkgId : undefined;
    const activeBool = isActive !== undefined ? isActive === 'true' : undefined;
    return this.tenantService.listTenants(
      resolvePage(page),
      resolveLimit(limit),
      search,
      pkgId,
      activeBool,
    );
  }

  @Get(':id')
  async getTenantDetail(@Param('id') id: string) {
    return this.tenantService.getTenantDetail(id);
  }

  @Post()
  async createTenant(
    @Body() dto: CreateAdminTenantDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.tenantService.createTenant(dto, adminId, adminEmail);
  }

  @Patch(':id')
  async updateTenant(
    @Param('id') id: string,
    @Body() dto: UpdateTenantDto & { packageId?: number; paidUntil?: string; trialEndsAt?: string },
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.tenantService.updateTenant(id, dto, adminId, adminEmail);
  }

  @Patch(':id/package')
  async changePackage(
    @Param('id') id: string,
    @Body() dto: ChangeTenantPackageDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.tenantService.changePackage(id, dto, adminId, adminEmail);
  }

  @Post(':id/extend')
  async extendSubscription(
    @Param('id') id: string,
    @Body() dto: ExtendSubscriptionDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.tenantService.extendSubscription(id, dto, adminId, adminEmail);
  }
}

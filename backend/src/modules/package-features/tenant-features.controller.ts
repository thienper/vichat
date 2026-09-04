import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { PackageFeaturesService } from './package-features.service';

/**
 * Endpoint cho SHOP frontend (không phải admin):
 *
 *   GET /tenant/me/features
 *
 * Trả về:
 *  - `registry`: metadata của tất cả feature flags + quotas (để FE render
 *    động, không phải đọc code backend để biết feature nào có).
 *  - `package`: thông tin gói hiện tại của tenant (id, name, priceMonthly, …).
 *  - `featureFlags`: giá trị thật trong DB của tenant.
 *  - `quotas`: cấu hình quota hiện tại.
 *
 * FE chỉ cần gọi 1 lần duy nhất → cache trong React Context → tất cả
 * component (Sidebar, landing, dashboard) đọc từ context.
 *
 * KHÔNG cần cache ngược về admin UI (admin gọi endpoint riêng
 * `/admin/billing/package-registry` đã có).
 */
@Controller('tenant/me')
@UseGuards(JwtAuthGuard)
export class TenantFeaturesController {
  constructor(private readonly packageFeatures: PackageFeaturesService) {}

  @Get('features')
  async getMyFeatures(@CurrentUser('tenantId') tenantId: string) {
    const pkg = await this.packageFeatures.getTenantPackageResolved(tenantId);
    return {
      // Reuse cùng builder với admin endpoint — đảm bảo schema đồng nhất
      // giữa 2 response. Thêm field mới chỉ cần sửa `listRegistry()` 1 chỗ.
      registry: this.packageFeatures.listRegistry(),
      package: pkg.package,
      featureFlags: pkg.featureFlags,
      quotas: pkg.quotas,
    };
  }
}

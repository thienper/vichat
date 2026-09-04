import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PackageFeaturesService } from '../package-features.service';
import {
  REQUIRE_FEATURE_METADATA_KEY,
  REQUIRE_QUOTA_METADATA_KEY,
  RequireQuotaOptions,
} from '../decorators/require-feature.decorator';

@Injectable()
export class PackageFeatureGuard implements CanActivate {
  private readonly logger = new Logger(PackageFeatureGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly packageFeaturesService: PackageFeaturesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeatures = this.reflector.getAllAndOverride<string[] | undefined>(
      REQUIRE_FEATURE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    const requiredQuota = this.reflector.getAllAndOverride<RequireQuotaOptions | undefined>(
      REQUIRE_QUOTA_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Không có metadata yêu cầu -> Cho phép đi tiếp không cần kiểm tra
    if (!requiredFeatures && !requiredQuota) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    // SECURITY: chỉ tin `user.tenantId` từ JwtAuthGuard. Không fallback sang
    // `x-tenant-id` header vì attacker có thể inject header bất kỳ — bypass
    // tenant isolation nếu attacker có 1 JWT hợp lệ thuộc tenant khác.
    const tenantId = user?.tenantId;

    if (!tenantId) {
      this.logger.warn(
        `[PackageFeatureGuard] Request to ${request.method} ${request.url} thiếu tenantId trong User context`,
      );
      throw new ForbiddenException({
        code: 'TENANT_NOT_FOUND',
        message: 'Không tìm thấy thông tin doanh nghiệp hợp lệ để xác thực quyền sử dụng tính năng.',
      });
    }

    // 1. Kiểm tra tính năng bắt buộc (Feature Flags)
    if (requiredFeatures && requiredFeatures.length > 0) {
      for (const featureKey of requiredFeatures) {
        await this.packageFeaturesService.assertFeature(tenantId, featureKey);
      }
    }

    // 2. Kiểm tra hạn mức (Quota Limit)
    if (requiredQuota) {
      await this.packageFeaturesService.assertQuota(
        tenantId,
        requiredQuota.key,
        requiredQuota.additionalCount ?? 1,
      );
    }

    return true;
  }
}

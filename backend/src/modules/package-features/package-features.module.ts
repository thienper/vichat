import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '../../infra/prisma.module';
import { PackageFeaturesService } from './package-features.service';
import { TenantFeaturesController } from './tenant-features.controller';
import { PackageFeatureGuard } from './guards/package-feature.guard';

/**
 * Global module để mọi module khác có thể inject PackageFeaturesService
 * và dùng PackageFeatureGuard mà không cần import lại từng chỗ.
 */
@Global()
@Module({
  imports: [PrismaModule],
  controllers: [TenantFeaturesController],
  providers: [PackageFeaturesService, PackageFeatureGuard],
  exports: [PackageFeaturesService, PackageFeatureGuard],
})
export class PackageFeaturesModule {}
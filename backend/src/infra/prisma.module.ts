import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Module global cung cấp `PrismaService` cho mọi module khác.
 *
 * Trước đây mỗi module (broadcast, staff, payment, ...) đều khai báo
 * `providers: [..., PrismaService]` riêng → Nest tạo một instance PrismaService
 * MỖI module (waste connection pool + khó share logic).
 *
 * Sau khi có module này:
 *  - Mọi module có inject `PrismaService` đều nhận CÙNG 1 instance (singleton).
 *  - Tương thích ngược 100%: các module cũ vẫn declare `providers: [PrismaService]`
 *    cục bộ, Nest cho phép đăng ký trùng class provider → vẫn hoạt động bình thường.
 *  - Module mới (PackageFeaturesModule) chỉ cần import PrismaModule rồi dùng.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
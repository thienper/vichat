import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Module global cung cấp `PrismaService` duy nhất (Singleton) cho toàn bộ ứng dụng.
 *
 * QUY TẮC BẮT BUỘC:
 * - PrismaModule được import ở AppModule và đánh dấu @Global().
 * - Mọi service/controller chỉ cần inject `PrismaService` vào constructor.
 * - TUYỆT ĐỐI KHÔNG khai báo `PrismaService` trong mảng `providers` của bất kỳ feature
 *   module nào khác. Việc khai báo trùng sẽ khiến NestJS tạo thêm instance PrismaClient
 *   mới, làm cạn kiệt Connection Pool của Supabase và làm chậm quá trình khởi động.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
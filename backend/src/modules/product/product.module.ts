import { Module, forwardRef } from '@nestjs/common';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { PrismaService } from '../../infra/prisma.service';
import { AiModule } from '../ai/ai.module';

/**
 * Sản phẩm, danh mục, media, đồng bộ giá
 */
@Module({
  imports: [forwardRef(() => AiModule)],
  controllers: [ProductController],
  providers: [ProductService, PrismaService],
  exports: [ProductService],
})
export class ProductModule {}

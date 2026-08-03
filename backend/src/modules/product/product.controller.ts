import { Controller } from '@nestjs/common';
import { ProductService } from './product.service';

/**
 * Sản phẩm, danh mục, media, đồng bộ giá
 */
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  // TODO: Implement endpoints
}

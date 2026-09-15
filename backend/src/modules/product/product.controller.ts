import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ImportProductsDto } from './dto/import-product.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * Quản lý Sản phẩm — CRUD & Seed mặc định
 */
@Controller('product')
@RequireFeature('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  /** Lấy tất cả sản phẩm của tenant */
  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.productService.findAll(tenantId);
  }

  /** Lấy chi tiết 1 sản phẩm theo ID */
  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.productService.findOne(tenantId, id);
  }

  /** Tạo sản phẩm mới */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.productService.create(tenantId, userId, dto);
  }

  /** Cập nhật sản phẩm */
  @Put(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(tenantId, id, dto);
  }

  /** Xóa sản phẩm */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.productService.remove(tenantId, id);
  }

  /** Nhập sản phẩm hàng loạt từ file CSV / Excel */
  @Post('import')
  @HttpCode(HttpStatus.OK)
  importProducts(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: ImportProductsDto,
  ) {
    return this.productService.importProducts(tenantId, userId, dto);
  }

  /** Đồng bộ vector embedding cho toàn bộ sản phẩm của tenant */
  @Post('sync-embeddings')
  syncEmbeddings(@CurrentUser('tenantId') tenantId: string) {
    return this.productService.syncEmbeddings(tenantId);
  }
}

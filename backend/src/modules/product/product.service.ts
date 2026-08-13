import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';



@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Lấy danh sách sản phẩm của tenant */
  async findAll(tenantId: string) {
    const list = await this.prisma.product.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return list.map(this.formatProduct);
  }

  /** Lấy chi tiết 1 sản phẩm theo ID */
  async findOne(tenantId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
    });

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    return this.formatProduct(product);
  }

  /** Tạo sản phẩm mới */
  async create(tenantId: string, userId: string, dto: CreateProductDto) {
    const existing = await this.prisma.product.findUnique({
      where: { tenantId_code: { tenantId, code: dto.code } },
    });

    if (existing) {
      throw new ConflictException(
        `Mã sản phẩm "${dto.code}" đã tồn tại trong hệ thống.`,
      );
    }

    const record = await this.prisma.product.create({
      data: {
        tenantId,
        code: dto.code,
        name: dto.name,
        price: dto.price,
        originalPrice: dto.originalPrice ?? 0,
        ownerAccount: dto.ownerAccount || 'Công ty',
        imageCount: dto.imageUrls?.length || 0,
        imageUrls: dto.imageUrls || [],
        isFeatured: dto.isFeatured ?? false,
        isSelling: dto.isSelling ?? true,
        sharingScope: dto.sharingScope || 'company',
        categoryGroup: dto.categoryGroup,
        unlockFeatures: dto.unlockFeatures || [],
        customAttributes: (dto.customAttributes as any) || [],
        createdBy: userId,
      },
    });

    this.logger.log(`Product created: ${record.id} (${record.code}) for tenant ${tenantId}`);
    return this.formatProduct(record);
  }

  /** Cập nhật sản phẩm */
  async update(tenantId: string, id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
    });

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    if (dto.code && dto.code !== product.code) {
      const conflict = await this.prisma.product.findUnique({
        where: { tenantId_code: { tenantId, code: dto.code } },
      });
      if (conflict) {
        throw new ConflictException(`Mã sản phẩm "${dto.code}" đã tồn tại.`);
      }
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.originalPrice !== undefined && { originalPrice: dto.originalPrice }),
        ...(dto.ownerAccount !== undefined && { ownerAccount: dto.ownerAccount }),
        ...(dto.imageUrls !== undefined && {
          imageUrls: dto.imageUrls,
          imageCount: dto.imageUrls.length,
        }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
        ...(dto.isSelling !== undefined && { isSelling: dto.isSelling }),
        ...(dto.sharingScope !== undefined && { sharingScope: dto.sharingScope }),
        ...(dto.categoryGroup !== undefined && { categoryGroup: dto.categoryGroup }),
        ...(dto.unlockFeatures !== undefined && { unlockFeatures: dto.unlockFeatures }),
        ...(dto.customAttributes !== undefined && { customAttributes: dto.customAttributes as any }),
      },
    });

    this.logger.log(`Product updated: ${id} for tenant ${tenantId}`);
    return this.formatProduct(updated);
  }

  /** Xóa sản phẩm */
  async remove(tenantId: string, id: string): Promise<void> {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
    });

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    await this.prisma.product.delete({ where: { id } });
    this.logger.log(`Product deleted: ${id} for tenant ${tenantId}`);
  }


  private formatProduct = (p: any) => {
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      price: p.price,
      originalPrice: p.originalPrice || 0,
      ownerAccount: p.ownerAccount || 'Công ty',
      imageCount: p.imageCount || (p.imageUrls ? p.imageUrls.length : 0),
      imageUrl: p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls[0] : undefined,
      imageUrls: p.imageUrls || [],
      isFeatured: !!p.isFeatured,
      isSelling: !!p.isSelling,
      sharingScope: (p.sharingScope as 'private' | 'company') || 'company',
      categoryGroup: p.categoryGroup || undefined,
      unlockFeatures: p.unlockFeatures || [],
      customAttributes: (p.customAttributes as any) || [],
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  };
}

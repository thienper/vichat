import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const DEFAULT_PRODUCTS = [
  {
    code: '040165',
    name: 'VIP Ổ khoá',
    price: 300000,
    originalPrice: 450000,
    ownerAccount: 'Chí Thiện 🔥',
    imageCount: 1,
    imageUrls: [
      'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60',
    ],
    isFeatured: true,
    isSelling: true,
    sharingScope: 'private',
    categoryGroup: 'Khóa thông minh',
    unlockFeatures: ['Vân tay', 'Mật mã', 'Thẻ từ'],
    customAttributes: [{ name: 'Bảo hành', value: '24 tháng' }],
  },
  {
    code: 'SP002',
    name: 'Khóa Cửa Vân Tay Face 3D Premium',
    price: 1200000,
    originalPrice: 1500000,
    ownerAccount: 'Nguyen Thi Ha',
    imageCount: 3,
    imageUrls: [
      'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=500&auto=format&fit=crop&q=60',
    ],
    isFeatured: true,
    isSelling: true,
    sharingScope: 'company',
    categoryGroup: 'Khóa cao cấp',
    unlockFeatures: [
      'Vân tay',
      'Face 3D',
      'App điện thoại mở từ xa +1tr',
    ],
    customAttributes: [
      { name: 'Chất liệu', value: 'Hợp kim nhôm nguyên khối' },
    ],
  },
  {
    code: 'SP003',
    name: 'Bộ Camera An Ninh AI 360',
    price: 850000,
    originalPrice: 1100000,
    ownerAccount: 'Trang của Thiện',
    imageCount: 2,
    imageUrls: [
      'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=500&auto=format&fit=crop&q=60',
    ],
    isFeatured: false,
    isSelling: true,
    sharingScope: 'company',
    categoryGroup: 'Thiết bị an ninh',
    unlockFeatures: ['App điện thoại cài đặt'],
    customAttributes: [{ name: 'Độ phân giải', value: '2K UltraHD' }],
  },
];

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Lấy danh sách sản phẩm của tenant (tự động seed nếu tenant chưa có) */
  async findAll(tenantId: string, userId?: string) {
    let list = await this.prisma.product.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });

    if (list.length === 0) {
      await this.seedDefaults(tenantId, userId);
      list = await this.prisma.product.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      });
    }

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

  /** Seed 3 mẫu sản phẩm mặc định khi tenant mới tạo */
  async seedDefaults(tenantId: string, userId?: string): Promise<void> {
    const data = DEFAULT_PRODUCTS.map((p) => ({
      tenantId,
      code: p.code,
      name: p.name,
      price: p.price,
      originalPrice: p.originalPrice,
      ownerAccount: p.ownerAccount,
      imageCount: p.imageCount,
      imageUrls: p.imageUrls,
      isFeatured: p.isFeatured,
      isSelling: p.isSelling,
      sharingScope: p.sharingScope,
      categoryGroup: p.categoryGroup,
      unlockFeatures: p.unlockFeatures,
      customAttributes: p.customAttributes as any,
      createdBy: userId || null,
    }));

    await this.prisma.product.createMany({
      data,
      skipDuplicates: true,
    });
    this.logger.log(`Seeded default products for tenant: ${tenantId}`);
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

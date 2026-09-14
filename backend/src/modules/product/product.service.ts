import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ImportProductsDto } from './dto/import-product.dto';
import { VectorStoreService } from '../ai/vector-store/vector-store.service';

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => VectorStoreService))
    private readonly vectorStoreService: VectorStoreService,
  ) {}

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

    // 1. Lưu sản phẩm vào DB
    const record = await this.prisma.product.create({
      data: {
        tenantId,
        code: dto.code,
        name: dto.name,
        description: dto.description || null,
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

    // 2. Tính toán Vector Embedding ngầm (không chặn UI)
    this.computeAndSaveEmbedding(tenantId, record.id, record).catch((err) => {
      this.logger.warn(`Lỗi tạo vector embedding cho SP ${record.code}: ${err?.message}`);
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
        ...(dto.description !== undefined && { description: dto.description }),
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

    // Tính lại vector nếu thông tin sản phẩm thay đổi
    this.computeAndSaveEmbedding(tenantId, updated.id, updated).catch((err) => {
      this.logger.warn(`Lỗi cập nhật vector embedding cho SP ${updated.code}: ${err?.message}`);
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
    this.vectorStoreService.deleteDocumentBySource(tenantId, 'product', id).catch((err) => {
      this.logger.warn(`Lỗi xóa vector embedding cho SP ${id}: ${err?.message}`);
    });
    this.logger.log(`Product deleted: ${id} for tenant ${tenantId}`);
  }

  /**
   * Nhập sản phẩm hàng loạt từ CSV / Excel
   * @param tenantId Mã định danh tenant
   * @param userId Người thực hiện import
   * @param dto Danh sách sản phẩm và chế độ trùng mã ('skip' | 'update')
   */
  async importProducts(tenantId: string, userId: string, dto: ImportProductsDto) {
    const { items, mode = 'skip' } = dto;
    if (!items || items.length === 0) {
      return { total: 0, created: 0, updated: 0, skipped: 0, errors: [] };
    }

    const errors: string[] = [];
    // 1. Lấy tất cả mã sản phẩm trong payload để check trùng trong 1 SQL query (Rule 4: Tránh N+1)
    const codes = Array.from(new Set(items.map((i) => i.code?.trim()))).filter(Boolean);
    const existingProducts = await this.prisma.product.findMany({
      where: {
        tenantId,
        code: { in: codes },
      },
    });

    const existingMap = new Map<string, any>(existingProducts.map((p) => [p.code, p]));

    const toCreateData: any[] = [];
    const toUpdateOps: any[] = [];
    let skippedCount = 0;

    // Track codes in current batch to avoid internal duplicates
    const seenBatchCodes = new Set<string>();

    for (const item of items) {
      const code = item.code?.trim();
      if (!code || !item.name?.trim()) {
        errors.push(`Dòng SP không hợp lệ (thiếu mã hoặc tên): ${JSON.stringify(item)}`);
        continue;
      }

      if (seenBatchCodes.has(code)) {
        skippedCount++;
        continue; // Trùng mã ngay trong file
      }
      seenBatchCodes.add(code);

      const existing = existingMap.get(code);

      if (existing) {
        if (mode === 'update') {
          toUpdateOps.push({
            id: existing.id,
            code,
            data: {
              name: item.name.trim(),
              ...(item.description !== undefined && { description: item.description }),
              price: item.price ?? existing.price,
              originalPrice: item.originalPrice ?? existing.originalPrice,
              ownerAccount: item.ownerAccount || existing.ownerAccount,
              imageUrls: item.imageUrls ?? existing.imageUrls,
              imageCount: item.imageUrls ? item.imageUrls.length : existing.imageCount,
              isFeatured: item.isFeatured ?? existing.isFeatured,
              isSelling: item.isSelling ?? existing.isSelling,
              sharingScope: item.sharingScope || existing.sharingScope,
              categoryGroup: item.categoryGroup !== undefined ? item.categoryGroup : existing.categoryGroup,
              unlockFeatures: item.unlockFeatures ?? existing.unlockFeatures,
              customAttributes: (item.customAttributes as any) ?? existing.customAttributes,
            },
          });
        } else {
          skippedCount++;
        }
      } else {
        toCreateData.push({
          tenantId,
          code,
          name: item.name.trim(),
          description: item.description || null,
          price: item.price ?? 0,
          originalPrice: item.originalPrice ?? 0,
          ownerAccount: item.ownerAccount || 'Công ty',
          imageUrls: item.imageUrls || [],
          imageCount: item.imageUrls?.length || 0,
          isFeatured: item.isFeatured ?? false,
          isSelling: item.isSelling ?? true,
          sharingScope: item.sharingScope || 'company',
          categoryGroup: item.categoryGroup || null,
          unlockFeatures: item.unlockFeatures || [],
          customAttributes: (item.customAttributes as any) || [],
          createdBy: userId,
        });
      }
    }

    let createdCount = 0;
    let updatedCount = 0;

    // Thực thi Transaction
    await this.prisma.$transaction(async (tx) => {
      if (toCreateData.length > 0) {
        const createRes = await tx.product.createMany({
          data: toCreateData,
          skipDuplicates: true,
        });
        createdCount = createRes.count;
      }

      for (const op of toUpdateOps) {
        await tx.product.update({
          where: { id: op.id },
          data: op.data,
        });
        updatedCount++;
      }
    });

    this.logger.log(
      `Imported products for tenant ${tenantId}: ${createdCount} created, ${updatedCount} updated, ${skippedCount} skipped`,
    );

    // Kích hoạt tính toán embedding cho các sản phẩm vừa thêm/sửa ngầm
    this.syncEmbeddings(tenantId).catch((err) => {
      this.logger.warn(`Lỗi background sync embeddings sau khi import: ${err?.message}`);
    });

    return {
      total: items.length,
      created: createdCount,
      updated: updatedCount,
      skipped: skippedCount,
      errors,
    };
  }

  /**
   * Đồng bộ vector embedding hàng loạt cho tất cả sản phẩm của Shop qua pgvector
   */
  async syncEmbeddings(tenantId: string): Promise<{ total: number; success: number; failed: number }> {
    return this.vectorStoreService.syncAllProducts(tenantId);
  }

  /**
   * Tính toán và lưu vector embedding cho 1 sản phẩm vào pgvector
   */
  private async computeAndSaveEmbedding(tenantId: string, productId: string, product: any) {
    try {
      await this.vectorStoreService.upsertProductEmbedding(tenantId, {
        id: productId,
        code: product.code,
        name: product.name,
        description: product.description,
        price: product.price,
        originalPrice: product.originalPrice,
        categoryGroup: product.categoryGroup,
        unlockFeatures: product.unlockFeatures,
        customAttributes: product.customAttributes,
        isFeatured: product.isFeatured,
        ownerAccount: product.ownerAccount,
      });
    } catch (err: any) {
      this.logger.warn(`computeAndSaveEmbedding lỗi cho SP ${product.code}: ${err?.message}`);
    }
  }

  private formatProduct = (p: any) => {
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description || undefined,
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
      isEmbedded: !!p.isEmbedded,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  };
}


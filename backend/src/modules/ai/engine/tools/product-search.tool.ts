import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infra/prisma.service';

export interface ProductSearchParams {
  keyword?: string;
  categoryGroup?: string;
  minPrice?: number;
  maxPrice?: number;
  unlockFeatures?: string[];
  onlyFeatured?: boolean;
  limit?: number;
}

export interface MatchedProductItem {
  id: string;
  code: string;
  name: string;
  price: number;
  originalPrice: number;
  imageUrl?: string;
  imageUrls: string[];
  isFeatured: boolean;
  categoryGroup?: string;
  unlockFeatures: string[];
  customAttributes: Array<{ name: string; value: string }>;
}

export interface ProductSearchResult {
  summaryForLLM: string;
  products: MatchedProductItem[];
  totalFound: number;
}

@Injectable()
export class ProductSearchTool {
  private readonly logger = new Logger(ProductSearchTool.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tool Definition Schema for LLM Function Calling
   */
  getToolDeclaration() {
    return {
      name: 'search_products',
      description:
        'Tìm kiếm sản phẩm thực tế trong kho của cửa hàng theo nhu cầu khách hàng (loại cửa, khoảng giá, công năng mở khóa, tên model). Luôn gọi công cụ này khi khách hàng hỏi về giá, mẫu mã, hoặc tìm kiếm sản phẩm.',
      parameters: {
        type: 'OBJECT',
        properties: {
          keyword: {
            type: 'STRING',
            description: 'Từ khóa tìm kiếm (tên sản phẩm, mã hiệu hoặc thương hiệu)',
          },
          categoryGroup: {
            type: 'STRING',
            description: 'Danh mục sản phẩm (ví dụ: Khóa cửa nhôm, Khóa cửa gỗ, Khóa cổng sắt...)',
          },
          minPrice: {
            type: 'NUMBER',
            description: 'Mức giá tối thiểu (VND)',
          },
          maxPrice: {
            type: 'NUMBER',
            description: 'Mức giá tối đa (VND)',
          },
          unlockFeatures: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description: 'Các tính năng mở khóa yêu cầu: Vân tay, Thẻ từ, Mã số, App điện thoại, Face 3D, Chìa cơ',
          },
          onlyFeatured: {
            type: 'BOOLEAN',
            description: 'Chỉ tìm sản phẩm nổi bật / bán chạy',
          },
        },
      },
    };
  }

  /**
   * Execute real database search scoped by tenantId
   */
  async execute(
    tenantId: string,
    params: ProductSearchParams,
    allowedCategories: string[] = [],
    maxResults: number = 3,
  ): Promise<ProductSearchResult> {
    const { keyword, categoryGroup, minPrice, maxPrice, unlockFeatures, onlyFeatured } = params;

    const where: any = {
      tenantId,
      isSelling: true,
    };

    // Filter by allowed categories if configured
    if (allowedCategories.length > 0) {
      where.OR = allowedCategories.map((cat) => ({
        categoryGroup: { contains: cat, mode: 'insensitive' },
      }));
    }

    if (categoryGroup) {
      where.categoryGroup = { contains: categoryGroup, mode: 'insensitive' };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined && minPrice > 0) where.price.gte = Math.round(minPrice);
      if (maxPrice !== undefined && maxPrice > 0) where.price.lte = Math.round(maxPrice);
    }

    if (onlyFeatured) {
      where.isFeatured = true;
    }

    if (keyword && keyword.trim()) {
      const q = keyword.trim();
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { code: { contains: q, mode: 'insensitive' } },
            { categoryGroup: { contains: q, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const take = Math.min(params.limit || maxResults, 10);

    const rawList = await this.prisma.product.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 15, // fetch extra to filter in memory if needed
    });

    let filtered = rawList;

    // In-memory filter for unlockFeatures if requested
    if (unlockFeatures && unlockFeatures.length > 0) {
      const reqFeatures = unlockFeatures.map((f) => f.toLowerCase().trim());
      filtered = rawList.filter((p) => {
        const pFeatures = (p.unlockFeatures || []).map((f) => f.toLowerCase());
        return reqFeatures.some((rf) => pFeatures.some((pf) => pf.includes(rf) || rf.includes(pf)));
      });
      // If filtered is empty, fallback to rawList
      if (filtered.length === 0) filtered = rawList;
    }

    const finalSlice = filtered.slice(0, take);

    const formattedProducts: MatchedProductItem[] = finalSlice.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      price: p.price,
      originalPrice: p.originalPrice || 0,
      imageUrl: p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls[0] : undefined,
      imageUrls: p.imageUrls || [],
      isFeatured: !!p.isFeatured,
      categoryGroup: p.categoryGroup || undefined,
      unlockFeatures: p.unlockFeatures || [],
      customAttributes: (p.customAttributes as any) || [],
    }));

    if (formattedProducts.length === 0) {
      return {
        summaryForLLM: 'Không tìm thấy sản phẩm nào khớp chính xác với tiêu chí trong kho hiện tại.',
        products: [],
        totalFound: 0,
      };
    }

    const lines = formattedProducts.map((p) => {
      const priceStr = p.price > 0 ? `${p.price.toLocaleString('vi-VN')} VNĐ` : 'Liên hệ';
      const origStr = p.originalPrice > 0 ? ` (Giá gốc: ${p.originalPrice.toLocaleString('vi-VN')} VNĐ)` : '';
      const featStr = p.unlockFeatures.length > 0 ? ` | Mở khóa: ${p.unlockFeatures.join(', ')}` : '';
      const catStr = p.categoryGroup ? ` | Phân loại: ${p.categoryGroup}` : '';
      return `• [Mã: ${p.code}] ${p.name} - Giá: ${priceStr}${origStr}${catStr}${featStr}`;
    });

    const summary = `Tìm thấy ${formattedProducts.length} sản phẩm phù hợp trong kho:\n${lines.join('\n')}`;

    this.logger.log(`ProductSearchTool found ${formattedProducts.length} products for tenant ${tenantId}`);

    return {
      summaryForLLM: summary,
      products: formattedProducts,
      totalFound: formattedProducts.length,
    };
  }
}

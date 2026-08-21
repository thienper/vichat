import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infra/prisma.service';
import { EmbeddingService } from '../providers/embedding.service';

export interface ProductSearchParams {
  keyword?: string;
  categoryGroup?: string;
  minPrice?: number;
  maxPrice?: number;
  unlockFeatures?: string[];
  onlyFeatured?: boolean;
  limit?: number;
  excludeProductCodes?: string[];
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
  similarityScore?: number;
}

export interface ProductSearchResult {
  summaryForLLM: string;
  products: MatchedProductItem[];
  totalFound: number;
}

@Injectable()
export class ProductSearchTool {
  private readonly logger = new Logger(ProductSearchTool.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: EmbeddingService,
  ) {}

  /**
   * Tool Definition Schema for LLM Function Calling
   */
  getToolDeclaration() {
    return {
      name: 'search_products',
      description:
        'Tìm kiếm sản phẩm thực tế trong kho của cửa hàng theo nhu cầu khách hàng (loại cửa, khoảng giá, công năng mở khóa, tên model). Luôn gọi công cụ này khi khách hàng hỏi về giá, mẫu mã, hoặc tìm kiếm sản phẩm.',
      parameters: {
        type: 'object',
        properties: {
          keyword: {
            type: 'string',
            description: 'Từ khóa hoặc nhu cầu tìm kiếm (tên sản phẩm, mã hiệu, phong cách, mục đích sử dụng)',
          },
          categoryGroup: {
            type: 'string',
            description: 'Danh mục sản phẩm (ví dụ: Khóa cửa nhôm, Giày thể thao, Đồ gia dụng...)',
          },
          minPrice: {
            type: 'number',
            description: 'Mức giá tối thiểu (VND)',
          },
          maxPrice: {
            type: 'number',
            description: 'Mức giá tối đa (VND)',
          },
          unlockFeatures: {
            type: 'array',
            items: { type: 'string' },
            description: 'Các tính năng / đặc điểm yêu cầu',
          },
          onlyFeatured: {
            type: 'boolean',
            description: 'Chỉ tìm sản phẩm nổi bật / bán chạy',
          },
          limit: {
            type: 'number',
            description: 'Số lượng sản phẩm muốn lấy (từ 1 đến 10). Khi khách yêu cầu số lượng cụ thể (ví dụ: "gửi thêm 5 mẫu", "cho xem 6 mẫu nữa") thì truyền đúng số đó vào đây.',
          },
          excludeProductCodes: {
            type: 'array',
            items: { type: 'string' },
            description: 'Danh sách mã sản phẩm (Mã SP) đã gửi cho khách trước đó, cần loại trừ khỏi kết quả để tránh gửi trùng lặp.',
          },
        },
      },
    };
  }

  /**
   * Thực hiện tìm kiếm Hybrid Search (SQL Filtering + Vector Semantic Similarity)
   */
  async execute(
    tenantId: string,
    params: ProductSearchParams,
    allowedCategories: string[] = [],
    maxResults: number = 3,
  ): Promise<ProductSearchResult> {
    const { keyword, categoryGroup, minPrice, maxPrice, unlockFeatures, onlyFeatured, excludeProductCodes } = params;

    // 1. SQL Filter cứng (Đảm bảo cô lập 100% Tenant và lọc đúng giá/trạng thái)
    const where: any = {
      tenantId,
      isSelling: true,
    };

    // Exclude previously sent product codes to avoid duplicates
    if (excludeProductCodes && excludeProductCodes.length > 0) {
      where.code = { notIn: excludeProductCodes };
    }

    // Lọc theo danh mục được phép cấu hình trong AI Config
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

    const take = Math.min(params.limit || maxResults, 10);

    // 2. Lấy danh sách ứng viên đạt các tiêu chí SQL cứng
    let rawList = await this.prisma.product.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 30, // Lấy 30 ứng viên để so khớp semantic
    });

    // Nếu lọc cứng theo categoryGroup bị 0 kết quả (do lệch ngôn ngữ Anh/Việt), fallback bỏ categoryGroup cứng
    if (rawList.length === 0 && categoryGroup) {
      const fallbackWhere = { ...where };
      delete fallbackWhere.categoryGroup;
      rawList = await this.prisma.product.findMany({
        where: fallbackWhere,
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 30,
      });
    }

    if (rawList.length === 0) {
      return {
        summaryForLLM: 'Không tìm thấy sản phẩm nào trong kho khớp với tiêu chí tìm kiếm.',
        products: [],
        totalFound: 0,
      };
    }

    // 3. Vector Semantic & Multi-Token Keyword Ranking
    let rankedProducts: Array<any & { similarityScore?: number }> = rawList;

    if (keyword && keyword.trim()) {
      const q = keyword.trim();

      // Thử tạo vector embedding cho câu truy vấn của khách
      let queryVector: number[] | null = null;
      try {
        queryVector = await this.embeddingService.generateEmbedding(tenantId, q);
      } catch (embErr: any) {
        // Fallback về text scoring
      }

      if (queryVector && queryVector.length > 0) {
        rankedProducts = rawList.map((prod) => {
          let score = 0;
          if (prod.embedding && Array.isArray(prod.embedding) && prod.embedding.length > 0) {
            score = this.embeddingService.cosineSimilarity(queryVector!, prod.embedding);
          } else {
            const qLower = q.toLowerCase();
            const nameMatch = prod.name.toLowerCase().includes(qLower) ? 0.7 : 0;
            const codeMatch = prod.code.toLowerCase().includes(qLower) ? 0.9 : 0;
            const catMatch = prod.categoryGroup?.toLowerCase().includes(qLower) ? 0.5 : 0;
            score = Math.max(nameMatch, codeMatch, catMatch);
          }
          return { ...prod, similarityScore: score };
        });
      } else {
        // Multi-token text matching
        const qLower = q.toLowerCase();
        const qTokens = qLower.split(/\s+/).filter(Boolean);
        rankedProducts = rawList.map((p) => {
          const nameLower = (p.name || '').toLowerCase();
          const codeLower = (p.code || '').toLowerCase();
          const catLower = (p.categoryGroup || '').toLowerCase();
          let score = 0;
          if (nameLower.includes(qLower)) score += 1.0;
          if (codeLower.includes(qLower)) score += 1.2;
          if (catLower.includes(qLower)) score += 0.8;
          for (const token of qTokens) {
            if (nameLower.includes(token)) score += 0.4;
            if (catLower.includes(token)) score += 0.3;
          }
          return { ...p, similarityScore: score };
        });
      }

      // Sắp xếp: Ưu tiên độ tương đồng, sau đó là nổi bật (isFeatured)
      rankedProducts.sort((a, b) => {
        const scoreDiff = (b.similarityScore || 0) - (a.similarityScore || 0);
        if (Math.abs(scoreDiff) > 0.05) return scoreDiff;
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return 0;
      });
    }

    // 4. Lọc thêm tính năng unlockFeatures nếu có yêu cầu
    if (unlockFeatures && unlockFeatures.length > 0) {
      const reqFeatures = unlockFeatures.map((f) => f.toLowerCase().trim());
      const featureFiltered = rankedProducts.filter((p) => {
        const pFeatures = (p.unlockFeatures || []).map((f) => f.toLowerCase());
        return reqFeatures.some((rf) => pFeatures.some((pf) => pf.includes(rf) || rf.includes(pf)));
      });
      if (featureFiltered.length > 0) {
        rankedProducts = featureFiltered;
      }
    }

    const finalSlice = rankedProducts.slice(0, take);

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
      similarityScore: p.similarityScore,
    }));

    const lines = formattedProducts.map((p) => {
      const priceStr = p.price > 0 ? `${p.price.toLocaleString('vi-VN')} VNĐ` : 'Liên hệ';
      const origStr = p.originalPrice > 0 ? ` (Giá gốc: ${p.originalPrice.toLocaleString('vi-VN')} VNĐ)` : '';
      const featStr = p.unlockFeatures.length > 0 ? ` | Mở khóa/Đặc điểm: ${p.unlockFeatures.join(', ')}` : '';
      const catStr = p.categoryGroup ? ` | Danh mục: ${p.categoryGroup}` : '';
      return `• [Mã: ${p.code}] ${p.name} - Giá: ${priceStr}${origStr}${catStr}${featStr}`;
    });

    const summary = `Tìm thấy ${formattedProducts.length} sản phẩm phù hợp trong kho:\n${lines.join('\n')}`;

    this.logger.log(`Hybrid ProductSearchTool found ${formattedProducts.length} products for tenant ${tenantId}`);

    return {
      summaryForLLM: summary,
      products: formattedProducts,
      totalFound: formattedProducts.length,
    };
  }
}

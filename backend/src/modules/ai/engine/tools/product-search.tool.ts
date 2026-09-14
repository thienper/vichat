import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infra/prisma.service';
import { VectorStoreService } from '../../vector-store/vector-store.service';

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
  description?: string;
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
    private readonly vectorStoreService: VectorStoreService,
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
   * Thực hiện tìm kiếm pgvector Semantic Search kết hợp SQL Filtering
   */
  async execute(
    tenantId: string,
    params: ProductSearchParams,
    allowedCategories: string[] = [],
    maxResults: number = 3,
  ): Promise<ProductSearchResult> {
    const res = await this.vectorStoreService.searchProducts(tenantId, {
      keyword: params.keyword,
      categoryGroup: params.categoryGroup,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      unlockFeatures: params.unlockFeatures,
      onlyFeatured: params.onlyFeatured,
      excludeProductCodes: params.excludeProductCodes,
      allowedCategories,
      limit: params.limit || maxResults,
    });

    const products: MatchedProductItem[] = res.products.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description || undefined,
      price: p.price,
      originalPrice: p.originalPrice || 0,
      imageUrl: p.imageUrl,
      imageUrls: p.imageUrls,
      isFeatured: p.isFeatured,
      categoryGroup: p.categoryGroup || undefined,
      unlockFeatures: p.unlockFeatures || [],
      customAttributes: (p.customAttributes as Array<{ name: string; value: string }>) || [],
      similarityScore: p.similarityScore,
    }));

    return {
      summaryForLLM: res.summaryForLLM,
      products,
      totalFound: res.totalFound,
    };
  }
}

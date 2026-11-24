import { Injectable, Logger, NotFoundException, BadRequestException, Optional } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { ShopAIKeyEmbeddingService } from './shopaikey-embedding.service';
import { DocumentParserService } from './document-parser.service';
import { TextSplitterService } from './text-splitter.service';
import {
  HybridRetrievalService,
  HybridSearchOptions,
  HybridSearchResponse,
} from './hybrid-retrieval.service';
import {
  buildProductSpecText,
  formatCustomAttributesText,
  normalizeVietnamese,
  pruneConflictingSpecProducts,
} from './vietnamese-query.util';
import { v4 as uuidv4 } from 'uuid';

export interface ProductEmbeddingInput {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  price?: number;
  originalPrice?: number;
  categoryGroup?: string | null;
  unlockFeatures?: string[];
  customAttributes?: Array<{ name: string; value: string }> | unknown;
  isFeatured?: boolean;
  ownerAccount?: string;
}

export interface SemanticSearchResult {
  id: string;
  documentId: string;
  content: string;
  similarity: number;
  sourceType: string;
  sourceId: string | null;
  title: string;
  metadata: Record<string, unknown> | null;
}

export interface ProductSearchOptions {
  keyword?: string;
  categoryGroup?: string;
  minPrice?: number;
  maxPrice?: number;
  unlockFeatures?: string[];
  onlyFeatured?: boolean;
  excludeProductCodes?: string[];
  allowedCategories?: string[];
  limit?: number;
}

export interface ProductSearchResultItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  price: number;
  originalPrice: number;
  categoryGroup?: string | null;
  imageUrls: string[];
  imageUrl?: string;
  isFeatured: boolean;
  unlockFeatures: string[];
  customAttributes?: unknown;
  similarityScore?: number;
}

export interface ProductSearchResponse {
  summaryForLLM: string;
  products: ProductSearchResultItem[];
  totalFound: number;
}

export interface VectorStatsResponse {
  totalDocuments: number;
  totalChunks: number;
  embeddedProductsCount: number;
  totalProductsCount: number;
}

@Injectable()
export class VectorStoreService {
  private readonly logger = new Logger(VectorStoreService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: ShopAIKeyEmbeddingService,
    private readonly documentParserService: DocumentParserService,
    private readonly textSplitterService: TextSplitterService,
    @Optional() private readonly hybridRetrievalService?: HybridRetrievalService,
  ) {}

  /**
   * Batch insert nhiều DocumentChunk trong 1 câu lệnh SQL duy nhất (chống N+1),
   * đồng bộ cùng lúc embedding (pgvector), normalizedContent (pg_trgm) và tsv (PostgreSQL FTS).
   */
  private async batchInsertChunks(
    tenantId: string,
    documentId: string,
    items: Array<{ chunkIndex: number; content: string; tokenCount: number; vector: number[] }>,
  ): Promise<void> {
    if (items.length === 0) return;

    const valueClauses: string[] = [];
    const params: unknown[] = [];
    let pIdx = 1;

    for (const item of items) {
      const chunkId = uuidv4();
      const normalized = normalizeVietnamese(item.content);
      const vectorStr = `[${item.vector.join(',')}]`;

      valueClauses.push(
        `($${pIdx}, $${pIdx + 1}, $${pIdx + 2}, $${pIdx + 3}, $${pIdx + 4}, $${pIdx + 5}, to_tsvector('simple', $${pIdx + 5}), $${pIdx + 6}, $${pIdx + 7}::vector, NOW())`,
      );
      params.push(
        chunkId,
        documentId,
        tenantId,
        item.chunkIndex,
        item.content,
        normalized,
        item.tokenCount,
        vectorStr,
      );
      pIdx += 8;
    }

    const sql = `
      INSERT INTO "DocumentChunk" (
        "id", "documentId", "tenantId", "chunkIndex",
        "content", "normalizedContent", "tsv", "tokenCount", "embedding", "createdAt"
      )
      VALUES ${valueClauses.join(', ')};
    `;

    await this.prisma.$executeRawUnsafe(sql, ...params);
  }

  /**
   * Truy xuất lai 4 tầng ARCH-D (SQL Pre-filter + Song song Dense/Sparse + Adaptive RRF + Cross-Encoder Rerank).
   */
  async hybridSearch(
    tenantId: string,
    query: string,
    options: HybridSearchOptions = {},
  ): Promise<HybridSearchResponse> {
    if (this.hybridRetrievalService) {
      return this.hybridRetrievalService.search(tenantId, query, options);
    }

    const start = Date.now();
    const fallback = await this.semanticSearch(tenantId, query, options.topK ?? 5, options.sourceType);
    const totalMs = Date.now() - start;
    return {
      results: fallback.map((r, idx) => ({
        ...r,
        denseScore: r.similarity,
        denseRank: idx + 1,
      })),
      telemetry: {
        archMode: 'ARCH-A',
        queryCategory: 'semantic',
        rawQuery: query,
        normalizedQuery: normalizeVietnamese(query),
        skuTokens: [],
        specTokens: [],
        weights: { dense: 1, sparse: 0 },
        rrfAlpha: 60,
        filterMs: 0,
        denseMs: totalMs,
        sparseMs: 0,
        rrfMs: 0,
        rerankMs: 0,
        totalMs,
        denseCount: fallback.length,
        sparseCount: 0,
        fusedCount: fallback.length,
        finalCount: fallback.length,
        rerankApplied: false,
        rerankProvider: 'none',
        rerankModel: 'none',
        rerankSkippedReason: 'hybrid_service_unavailable',
        topChunks: [],
      },
    };
  }

  /**
   * Tạo hoặc cập nhật vector embedding trong pgvector cho 1 sản phẩm
   */
  async upsertProductEmbedding(tenantId: string, product: ProductEmbeddingInput): Promise<void> {
    try {
      const text = this.embeddingService.buildProductTextRepresentation({
        code: product.code,
        name: product.name,
        description: product.description,
        price: product.price,
        originalPrice: product.originalPrice,
        categoryGroup: product.categoryGroup,
        unlockFeatures: product.unlockFeatures,
        customAttributes: product.customAttributes as Array<{ name: string; value: string }>,
        isFeatured: product.isFeatured,
        ownerAccount: product.ownerAccount,
      });

      const vector = await this.embeddingService.embedText(text);
      if (!vector || vector.length === 0) {
        this.logger.warn(`Failed to generate embedding for product ${product.code}`);
        return;
      }

      // 1. Upsert KnowledgeDocument
      const doc = await this.prisma.knowledgeDocument.upsert({
        where: {
          tenantId_sourceType_sourceId: {
            tenantId,
            sourceType: 'product',
            sourceId: product.id,
          },
        },
        create: {
          tenantId,
          sourceType: 'product',
          sourceId: product.id,
          title: product.name,
          content: text,
          metadata: {
            code: product.code,
            categoryGroup: product.categoryGroup || null,
            price: product.price || 0,
            isFeatured: product.isFeatured || false,
          },
          isActive: true,
        },
        update: {
          title: product.name,
          content: text,
          metadata: {
            code: product.code,
            categoryGroup: product.categoryGroup || null,
            price: product.price || 0,
            isFeatured: product.isFeatured || false,
          },
          isActive: true,
        },
      });

      // 2. Cập nhật DocumentChunk trong pgvector + FTS tiếng Việt (ARCH-D)
      await this.prisma.documentChunk.deleteMany({
        where: { documentId: doc.id },
      });

      const tokenCount = Math.ceil(text.length / 4);
      await this.batchInsertChunks(tenantId, doc.id, [
        { chunkIndex: 0, content: text, tokenCount, vector },
      ]);

      // 3. Đánh dấu sản phẩm đã có vector
      await this.prisma.product.update({
        where: { id: product.id },
        data: { isEmbedded: true },
      });

      this.logger.log(`Upserted pgvector embedding for product ${product.code} (tenant: ${tenantId})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Error in upsertProductEmbedding for ${product.code}: ${msg}`);
      throw err;
    }
  }

  /**
   * Xóa KnowledgeDocument và DocumentChunk liên kết với một nguồn (ví dụ khi xóa sản phẩm)
   */
  async deleteDocumentBySource(tenantId: string, sourceType: string, sourceId: string): Promise<void> {
    try {
      const doc = await this.prisma.knowledgeDocument.findUnique({
        where: {
          tenantId_sourceType_sourceId: {
            tenantId,
            sourceType,
            sourceId,
          },
        },
      });

      if (doc) {
        await this.prisma.knowledgeDocument.delete({
          where: { id: doc.id },
        });
        this.logger.log(`Deleted knowledge document for source ${sourceType}:${sourceId}`);
      }

      if (sourceType === 'product') {
        await this.prisma.product.updateMany({
          where: { id: sourceId, tenantId },
          data: { isEmbedded: false },
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Error deleting knowledge document for ${sourceType}:${sourceId}: ${msg}`);
    }
  }

  /**
   * Tìm kiếm ngữ nghĩa (Semantic Search) qua pgvector
   */
  async semanticSearch(
    tenantId: string,
    query: string,
    topK = 5,
    sourceType?: string,
  ): Promise<SemanticSearchResult[]> {
    if (!query || !query.trim()) {
      return [];
    }

    try {
      const queryVector = await this.embeddingService.embedText(query);
      if (!queryVector || queryVector.length === 0) {
        return [];
      }

      const vectorStr = `[${queryVector.join(',')}]`;
      const sanitizedTopK = Math.min(Math.max(1, topK), 20);

      let rawResults: Array<{
        id: string;
        documentId: string;
        content: string;
        sourceType: string;
        sourceId: string | null;
        title: string;
        metadata: Record<string, unknown> | null;
        similarity: number;
      }> = [];

      if (sourceType) {
        rawResults = await this.prisma.$queryRawUnsafe<
          Array<{
            id: string;
            documentId: string;
            content: string;
            sourceType: string;
            sourceId: string | null;
            title: string;
            metadata: Record<string, unknown> | null;
            similarity: number;
          }>
        >(
          `SELECT 
             dc.id,
             dc."documentId",
             dc.content,
             kd."sourceType",
             kd."sourceId",
             kd.title,
             kd.metadata,
             1 - (dc.embedding <=> $1::vector) AS similarity
           FROM "DocumentChunk" dc
           JOIN "KnowledgeDocument" kd ON dc."documentId" = kd.id
           WHERE dc."tenantId" = $2
             AND kd."isActive" = true
             AND kd."sourceType" = $3
             AND dc.embedding IS NOT NULL
           ORDER BY dc.embedding <=> $1::vector ASC
           LIMIT $4;`,
          vectorStr,
          tenantId,
          sourceType,
          sanitizedTopK,
        );
      } else {
        rawResults = await this.prisma.$queryRawUnsafe<
          Array<{
            id: string;
            documentId: string;
            content: string;
            sourceType: string;
            sourceId: string | null;
            title: string;
            metadata: Record<string, unknown> | null;
            similarity: number;
          }>
        >(
          `SELECT 
             dc.id,
             dc."documentId",
             dc.content,
             kd."sourceType",
             kd."sourceId",
             kd.title,
             kd.metadata,
             1 - (dc.embedding <=> $1::vector) AS similarity
           FROM "DocumentChunk" dc
           JOIN "KnowledgeDocument" kd ON dc."documentId" = kd.id
           WHERE dc."tenantId" = $2
             AND kd."isActive" = true
             AND dc.embedding IS NOT NULL
           ORDER BY dc.embedding <=> $1::vector ASC
           LIMIT $3;`,
          vectorStr,
          tenantId,
          sanitizedTopK,
        );
      }

      return rawResults.map((row) => ({
        id: row.id,
        documentId: row.documentId,
        content: row.content,
        similarity: Number(row.similarity),
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        title: row.title,
        metadata: row.metadata,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Error executing semanticSearch: ${msg}`);
      return [];
    }
  }

  /**
   * Tìm kiếm sản phẩm thông minh kết hợp pgvector và SQL filters
   */
  async searchProducts(
    tenantId: string,
    options: ProductSearchOptions,
  ): Promise<ProductSearchResponse> {
    const {
      keyword,
      categoryGroup,
      minPrice,
      maxPrice,
      unlockFeatures,
      onlyFeatured,
      excludeProductCodes,
      allowedCategories = [],
      limit = 5,
    } = options;

    const takeLimit = Math.min(Math.max(1, limit), 10);

    // 1. Xây dựng điều kiện lọc SQL cho bảng Product
    const whereClause: Record<string, unknown> = {
      tenantId,
      isSelling: true,
    };

    if (excludeProductCodes && excludeProductCodes.length > 0) {
      whereClause.code = { notIn: excludeProductCodes };
    }

    if (allowedCategories.length > 0) {
      whereClause.OR = allowedCategories.map((cat) => ({
        categoryGroup: { contains: cat, mode: 'insensitive' },
      }));
    }

    if (categoryGroup) {
      whereClause.categoryGroup = { contains: categoryGroup, mode: 'insensitive' };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (minPrice !== undefined && minPrice > 0) priceFilter.gte = Math.round(minPrice);
      if (maxPrice !== undefined && maxPrice > 0) priceFilter.lte = Math.round(maxPrice);
      whereClause.price = priceFilter;
    }

    if (onlyFeatured) {
      whereClause.isFeatured = true;
    }

    if (unlockFeatures && unlockFeatures.length > 0) {
      whereClause.unlockFeatures = { hasSome: unlockFeatures };
    }

    // 2. Nếu có keyword, ưu tiên dùng kiến trúc truy xuất lai ARCH-D (SQL Pre-filter + Dense/Sparse + RRF + Rerank)
    const similarityMap = new Map<string, number>();

    if (keyword && keyword.trim()) {
      if (this.hybridRetrievalService) {
        const hybridRes = await this.hybridRetrievalService.search(tenantId, keyword.trim(), {
          topK: Math.max(takeLimit * 2, 10),
          sourceType: 'product',
          minPrice,
          maxPrice,
          categoryGroup,
          allowedCategories,
          excludeProductCodes,
          onlyFeatured,
          bypassChitchatGuard: true,
          enforceMultiSourceDiversity: false,
        });
        for (const match of hybridRes.results) {
          const isRelevant = hybridRes.telemetry.rerankApplied
            ? (match.rerankScore ?? 0) >= 0.12
            : match.similarity >= 0.25;
          if (match.sourceId && isRelevant) {
            similarityMap.set(match.sourceId, match.similarity);
          }
        }
      } else {
        const semanticMatches = await this.semanticSearch(
          tenantId,
          keyword.trim(),
          30,
          'product',
        );

        for (const match of semanticMatches) {
          if (match.sourceId && match.similarity >= 0.25) {
            similarityMap.set(match.sourceId, match.similarity);
          }
        }
      }
    }

    // 3. Lấy sản phẩm từ database
    let products: Array<{
      id: string;
      code: string;
      name: string;
      description?: string | null;
      price: number;
      originalPrice: number;
      categoryGroup: string | null;
      imageUrls: string[];
      isFeatured: boolean;
      unlockFeatures: string[];
      customAttributes: unknown;
    }> = [];

    if (similarityMap.size > 0) {
      // Ưu tiên tìm trong các ID trả về từ vector search
      const candidateIds = Array.from(similarityMap.keys());
      products = await this.prisma.product.findMany({
        where: {
          ...whereClause,
          id: { in: candidateIds },
        },
        select: {
          id: true,
          code: true,
          name: true,
          description: true,
          price: true,
          originalPrice: true,
          categoryGroup: true,
          imageUrls: true,
          isFeatured: true,
          unlockFeatures: true,
          customAttributes: true,
        },
      });

      // Sắp xếp lại theo điểm vector similarity giảm dần
      products.sort((a, b) => {
        const scoreA = similarityMap.get(a.id) ?? 0;
        const scoreB = similarityMap.get(b.id) ?? 0;
        return scoreB - scoreA;
      });
    }

    // Nếu không có kết quả từ vector:
    // - Khi có keyword cụ thể: thử khớp trực tiếp tên/mã/danh mục trong SQL (không xả bừa SP nổi bật không liên quan!)
    // - Khi không có keyword (khách xem chung): fallback danh sách SP nổi bật
    if (products.length === 0) {
      const trimmedKeyword = keyword?.trim();
      const fallbackWhere: Record<string, unknown> = trimmedKeyword
        ? {
            ...whereClause,
            OR: [
              { name: { contains: trimmedKeyword, mode: 'insensitive' } },
              { code: { contains: trimmedKeyword, mode: 'insensitive' } },
              { categoryGroup: { contains: trimmedKeyword, mode: 'insensitive' } },
            ],
          }
        : whereClause;

      products = await this.prisma.product.findMany({
        where: fallbackWhere,
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: takeLimit,
        select: {
          id: true,
          code: true,
          name: true,
          description: true,
          price: true,
          originalPrice: true,
          categoryGroup: true,
          imageUrls: true,
          isFeatured: true,
          unlockFeatures: true,
          customAttributes: true,
        },
      });
    }

    // Loại bỏ ứng viên có thông số mâu thuẫn trực tiếp với từ khóa tìm kiếm (ví dụ khách hỏi 10k mAh, loại mẫu 20000mAh)
    if (keyword && keyword.trim() && products.length > 1) {
      const beforeCount = products.length;
      products = pruneConflictingSpecProducts(
        products,
        (p) => buildProductSpecText(p),
        keyword.trim(),
      );
      if (products.length < beforeCount) {
        this.logger.log(
          `[Spec-Prune] Pruned ${beforeCount - products.length} spec-conflicting product(s) for keyword="${keyword.trim()}" (remaining: ${products.length})`,
        );
      }
    }

    // Giới hạn số lượng theo takeLimit
    const sliced = products.slice(0, takeLimit);

    const formattedItems: ProductSearchResultItem[] = sliced.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      categoryGroup: p.categoryGroup,
      imageUrls: p.imageUrls || [],
      imageUrl: p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls[0] : undefined,
      isFeatured: p.isFeatured,
      unlockFeatures: p.unlockFeatures,
      customAttributes: p.customAttributes,
      similarityScore: similarityMap.get(p.id),
    }));

    const summaryForLLM = this.formatProductSummaryForLLM(formattedItems);

    return {
      products: formattedItems,
      totalFound: formattedItems.length,
      summaryForLLM,
    };
  }

  /**
   * Đồng bộ toàn bộ sản phẩm của một tenant vào pgvector (dùng batch embedding)
   */
  async syncAllProducts(tenantId: string): Promise<{ total: number; success: number; failed: number }> {
    const products = await this.prisma.product.findMany({
      where: { tenantId },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        price: true,
        originalPrice: true,
        categoryGroup: true,
        unlockFeatures: true,
        customAttributes: true,
        isFeatured: true,
        ownerAccount: true,
      },
    });

    if (products.length === 0) {
      return { total: 0, success: 0, failed: 0 };
    }

    this.logger.log(`Starting pgvector batch sync for ${products.length} products (tenant: ${tenantId})`);

    let success = 0;
    let failed = 0;

    // Chuẩn bị text biểu diễn cho từng sản phẩm
    const productTexts = products.map((prod) => ({
      product: prod,
      text: this.embeddingService.buildProductTextRepresentation(prod),
    }));

    try {
      // Gọi embedBatch tối ưu API requests
      const textsOnly = productTexts.map((item) => item.text);
      const vectors = await this.embeddingService.embedBatch(textsOnly);

      const embeddedProductIds: string[] = [];

      for (let i = 0; i < products.length; i++) {
        const prod = products[i];
        const vector = vectors[i];
        const text = productTexts[i].text;

        if (!vector || vector.length === 0) {
          failed++;
          continue;
        }

        try {
          const doc = await this.prisma.knowledgeDocument.upsert({
            where: {
              tenantId_sourceType_sourceId: {
                tenantId,
                sourceType: 'product',
                sourceId: prod.id,
              },
            },
            create: {
              tenantId,
              sourceType: 'product',
              sourceId: prod.id,
              title: prod.name,
              content: text,
              metadata: {
                code: prod.code,
                categoryGroup: prod.categoryGroup || null,
                price: prod.price || 0,
                isFeatured: prod.isFeatured || false,
              },
              isActive: true,
            },
            update: {
              title: prod.name,
              content: text,
              metadata: {
                code: prod.code,
                categoryGroup: prod.categoryGroup || null,
                price: prod.price || 0,
                isFeatured: prod.isFeatured || false,
              },
              isActive: true,
            },
          });

          await this.prisma.documentChunk.deleteMany({
            where: { documentId: doc.id },
          });

          await this.batchInsertChunks(tenantId, doc.id, [
            { chunkIndex: 0, content: text, tokenCount: Math.ceil(text.length / 4), vector },
          ]);

          embeddedProductIds.push(prod.id);
          success++;
        } catch (itemErr: unknown) {
          const msg = itemErr instanceof Error ? itemErr.message : String(itemErr);
          this.logger.warn(`Failed to store vector for product ${prod.code}: ${msg}`);
          failed++;
        }
      }

      // Batch update cờ isEmbedded bằng 1 SQL query thay vì N queries
      if (embeddedProductIds.length > 0) {
        await this.prisma.product.updateMany({
          where: { tenantId, id: { in: embeddedProductIds } },
          data: { isEmbedded: true },
        });
      }
    } catch (batchErr: unknown) {
      const msg = batchErr instanceof Error ? batchErr.message : String(batchErr);
      this.logger.error(`Batch embedding failed for tenant ${tenantId}: ${msg}`);
      // Fallback: từng sản phẩm một nếu batch thất bại
      for (const prod of products) {
        try {
          await this.upsertProductEmbedding(tenantId, prod);
          success++;
        } catch {
          failed++;
        }
      }
    }

    this.logger.log(`Completed pgvector sync for tenant ${tenantId}: ${success}/${products.length} succeeded, ${failed} failed`);
    return { total: products.length, success, failed };
  }

  /**
   * Lấy thống kê vector store của tenant
   */
  async getStats(tenantId: string): Promise<VectorStatsResponse> {
    const [totalDocuments, totalChunks, embeddedProductsCount, totalProductsCount] = await Promise.all([
      this.prisma.knowledgeDocument.count({ where: { tenantId } }),
      this.prisma.documentChunk.count({ where: { tenantId } }),
      this.prisma.product.count({ where: { tenantId, isEmbedded: true } }),
      this.prisma.product.count({ where: { tenantId } }),
    ]);

    return {
      totalDocuments,
      totalChunks,
      embeddedProductsCount,
      totalProductsCount,
    };
  }

  /**
   * Định dạng tóm tắt sản phẩm để đưa vào prompt context của LLM
   */
  private formatProductSummaryForLLM(products: ProductSearchResultItem[]): string {
    if (products.length === 0) {
      return 'Không tìm thấy sản phẩm nào trong kho khớp với tiêu chí tìm kiếm.';
    }

    const lines = products.map((p, idx) => {
      const priceStr = new Intl.NumberFormat('vi-VN').format(p.price);
      let details = `${idx + 1}. [Mã: ${p.code}] ${p.name} - Giá: ${priceStr} VNĐ`;

      if (p.categoryGroup) {
        details += ` | Danh mục: ${p.categoryGroup}`;
      }
      const attrsText = formatCustomAttributesText(p.customAttributes);
      if (attrsText) {
        details += ` | Thông số: ${attrsText}`;
      }
      if (p.description && p.description.trim()) {
        details += ` | Mô tả: ${p.description.trim()}`;
      }
      if (p.unlockFeatures && p.unlockFeatures.length > 0) {
        details += ` | Tính năng: ${p.unlockFeatures.join(', ')}`;
      }
      if (p.similarityScore !== undefined) {
        details += ` | Độ khớp ngữ nghĩa: ${(p.similarityScore * 100).toFixed(1)}%`;
      }
      return details;
    });

    return (
      `Dưới đây là danh sách sản phẩm ỨNG VIÊN trong kho:\n${lines.join('\n')}\n` +
      `[LƯU Ý CHỌN THẺ]: Chỉ chọn gửi thẻ cho sản phẩm THỰC SỰ KHỚP tiêu chí khách yêu cầu bằng thẻ ẩn ở dòng cuối: [SEND_CARDS: MÃ_1, MÃ_2] hoặc [SEND_CARDS: NONE].`
    );
  }

  // ════════════════════════════════════════════════════════════════════
  // ENTERPRISE KNOWLEDGE BASE & DOCUMENT MANAGEMENT
  // ════════════════════════════════════════════════════════════════════

  /**
   * Tạo tài liệu tri thức từ văn bản nhập tay
   */
  async createDocumentFromText(
    tenantId: string,
    input: {
      title: string;
      content: string;
      sourceType?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<{ id: string; title: string; chunkCount: number; message: string }> {
    const { title, content, sourceType = 'custom', metadata = {} } = input;
    if (!content || !content.trim()) {
      throw new BadRequestException('Nội dung tài liệu không được để trống.');
    }

    // 1. Chia chunk ngữ nghĩa có bảo toàn tiêu đề tài liệu & mục (ARCH-D Mục 3.1.1)
    const chunks = this.textSplitterService.splitText(content, {
      documentTitle: title.trim(),
      preserveHeadings: true,
    });
    if (chunks.length === 0) {
      throw new BadRequestException('Không thể phân tách nội dung tài liệu thành các đoạn.');
    }

    // 2. Batch embedding
    const chunkTexts = chunks.map((c) => c.content);
    const vectors = await this.embeddingService.embedBatch(chunkTexts);

    // 3. Tạo KnowledgeDocument
    const doc = await this.prisma.knowledgeDocument.create({
      data: {
        tenantId,
        sourceType,
        title: title.trim(),
        content,
        metadata: (metadata as any) || null,
        isActive: true,
      },
    });

    // 4. Batch insert toàn bộ chunks vào pgvector + FTS tiếng Việt trong 1 SQL query
    const chunkRows = chunks
      .map((chunk, i) => ({
        chunkIndex: chunk.index,
        content: chunk.content,
        tokenCount: chunk.tokenCount,
        vector: vectors[i],
      }))
      .filter((item) => Array.isArray(item.vector) && item.vector.length > 0);

    await this.batchInsertChunks(tenantId, doc.id, chunkRows);

    this.logger.log(`Created knowledge document "${doc.title}" with ${chunks.length} chunks (tenant: ${tenantId})`);
    return {
      id: doc.id,
      title: doc.title,
      chunkCount: chunks.length,
      message: `Đã xử lý và tạo ${chunks.length} vector embeddings cho tài liệu thành công.`,
    };
  }

  /**
   * Tạo tài liệu tri thức từ file upload (PDF, DOCX, TXT, MD, CSV)
   */
  async createDocumentFromFile(
    tenantId: string,
    fileBuffer: Buffer,
    fileName: string,
    mimeType?: string,
    customTitle?: string,
  ): Promise<{ id: string; title: string; chunkCount: number; message: string }> {
    // 1. Trích xuất text từ file buffer
    const parsed = await this.documentParserService.parseBuffer(fileBuffer, fileName, mimeType);
    const title = (customTitle && customTitle.trim()) || fileName;

    return this.createDocumentFromText(tenantId, {
      title,
      content: parsed.text,
      sourceType: 'file',
      metadata: {
        ...(parsed.metadata || {}),
        fileName,
        mimeType,
      },
    });
  }

  /**
   * Danh sách tài liệu tri thức của tenant
   */
  async listDocuments(tenantId: string, sourceType?: string) {
    const where: any = { tenantId };
    if (sourceType) {
      where.sourceType = sourceType;
    }

    const docs = await this.prisma.knowledgeDocument.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        sourceType: true,
        sourceId: true,
        metadata: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { chunks: true },
        },
      },
    });

    return docs.map((d) => ({
      id: d.id,
      title: d.title,
      sourceType: d.sourceType,
      sourceId: d.sourceId,
      metadata: d.metadata,
      isActive: d.isActive,
      chunkCount: d._count?.chunks ?? 0,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }));
  }

  /**
   * Chi tiết tài liệu kèm danh sách chunk
   */
  async getDocumentDetails(tenantId: string, id: string) {
    const doc = await this.prisma.knowledgeDocument.findFirst({
      where: { id, tenantId },
      include: {
        chunks: {
          select: {
            id: true,
            chunkIndex: true,
            content: true,
            tokenCount: true,
            createdAt: true,
          },
          orderBy: { chunkIndex: 'asc' },
        },
      },
    });

    if (!doc) {
      throw new NotFoundException('Không tìm thấy tài liệu trong kho tri thức.');
    }

    return doc;
  }

  /**
   * Bật/tắt trạng thái hiệu lực của tài liệu
   */
  async toggleDocumentActive(tenantId: string, id: string, isActive: boolean) {
    const doc = await this.prisma.knowledgeDocument.findFirst({
      where: { id, tenantId },
    });

    if (!doc) {
      throw new NotFoundException('Không tìm thấy tài liệu trong kho tri thức.');
    }

    return this.prisma.knowledgeDocument.update({
      where: { id },
      data: { isActive },
    });
  }

  /**
   * Xóa tài liệu khỏi kho tri thức
   */
  async deleteDocument(tenantId: string, id: string): Promise<{ success: boolean; message: string }> {
    const doc = await this.prisma.knowledgeDocument.findFirst({
      where: { id, tenantId },
    });

    if (!doc) {
      throw new NotFoundException('Không tìm thấy tài liệu trong kho tri thức.');
    }

    await this.prisma.knowledgeDocument.delete({
      where: { id },
    });

    if (doc.sourceType === 'product' && doc.sourceId) {
      await this.prisma.product.updateMany({
        where: { id: doc.sourceId, tenantId },
        data: { isEmbedded: false },
      });
    }

    this.logger.log(`Deleted knowledge document ${id} (${doc.title})`);
    return { success: true, message: 'Đã xóa tài liệu và dữ liệu vector thành công.' };
  }

  /**
   * Tính toán lại vector embedding cho tài liệu
   */
  async reindexDocument(tenantId: string, id: string): Promise<{ success: boolean; chunkCount: number; message: string }> {
    const doc = await this.prisma.knowledgeDocument.findFirst({
      where: { id, tenantId },
    });

    if (!doc) {
      throw new NotFoundException('Không tìm thấy tài liệu trong kho tri thức.');
    }

    // Xóa các chunk cũ
    await this.prisma.documentChunk.deleteMany({
      where: { documentId: doc.id },
    });

    // Chia lại chunk giữ tiêu đề ngữ cảnh và sinh lại vector + FTS
    const chunks = this.textSplitterService.splitText(doc.content, {
      documentTitle: doc.title,
      preserveHeadings: true,
    });
    const chunkTexts = chunks.map((c) => c.content);
    const vectors = await this.embeddingService.embedBatch(chunkTexts);

    const chunkRows = chunks
      .map((chunk, i) => ({
        chunkIndex: chunk.index,
        content: chunk.content,
        tokenCount: chunk.tokenCount,
        vector: vectors[i],
      }))
      .filter((item) => Array.isArray(item.vector) && item.vector.length > 0);

    await this.batchInsertChunks(tenantId, doc.id, chunkRows);

    await this.prisma.knowledgeDocument.update({
      where: { id },
      data: { updatedAt: new Date() },
    });

    this.logger.log(`Reindexed document "${doc.title}" with ${chunks.length} chunks`);
    return {
      success: true,
      chunkCount: chunks.length,
      message: `Đã tính toán lại vector thành công với ${chunks.length} chunks.`,
    };
  }
}

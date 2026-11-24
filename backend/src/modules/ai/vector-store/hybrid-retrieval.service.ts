import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { ShopAIKeyEmbeddingService } from './shopaikey-embedding.service';
import { RerankerService, RerankerProviderType } from './reranker.service';
import {
  analyzeVietnameseQuery,
  extractQueryContentTerms,
  QueryCategory,
  normalizeVietnamese,
} from './vietnamese-query.util';

export type ArchMode = 'ARCH-D' | 'ARCH-C' | 'ARCH-B' | 'ARCH-A';

export interface HybridSearchOptions {
  topK?: number;
  denseTopK?: number;
  sparseTopK?: number;
  rrfTopN?: number;
  rrfAlpha?: number;
  archMode?: ArchMode;
  sourceType?: string;
  sourceTypes?: string[];
  minPrice?: number;
  maxPrice?: number;
  categoryGroup?: string;
  allowedCategories?: string[];
  excludeProductCodes?: string[];
  onlyFeatured?: boolean;
  /** Bỏ qua chitchat guard (ví dụ khi người dùng test trực tiếp ở trang Sandbox Vector Test) */
  bypassChitchatGuard?: boolean;
  /** Đảm bảo cân bằng nguồn product + knowledge cho câu hỏi lai đa nguồn */
  enforceMultiSourceDiversity?: boolean;
}

export interface HybridSearchResult {
  id: string;
  documentId: string;
  content: string;
  sourceType: string;
  sourceId: string | null;
  title: string;
  metadata: Record<string, unknown> | null;
  /** Điểm cuối cùng dùng để xếp hạng (rerankScore nếu có, else rrfScore/dense/sparse) */
  similarity: number;
  denseScore?: number;
  sparseScore?: number;
  rrfScore?: number;
  rerankScore?: number;
  denseRank?: number;
  sparseRank?: number;
}

export interface RetrievalTelemetryChunkSummary {
  id: string;
  title: string;
  sourceType: string;
  sourceId: string | null;
  denseRank?: number;
  sparseRank?: number;
  denseScore?: number;
  sparseScore?: number;
  rrfScore?: number;
  rerankScore?: number;
}

export interface RetrievalTelemetry {
  archMode: ArchMode;
  queryCategory: QueryCategory;
  rawQuery: string;
  normalizedQuery: string;
  skuTokens: string[];
  specTokens: string[];
  weights: { dense: number; sparse: number };
  rrfAlpha: number;
  filterMs: number;
  denseMs: number;
  sparseMs: number;
  rrfMs: number;
  rerankMs: number;
  totalMs: number;
  denseCount: number;
  sparseCount: number;
  fusedCount: number;
  finalCount: number;
  rerankApplied: boolean;
  rerankProvider: RerankerProviderType;
  rerankModel: string;
  rerankSkippedReason?: string;
  rerankTokensUsed?: number;
  topChunks: RetrievalTelemetryChunkSummary[];
}

export interface HybridSearchResponse {
  results: HybridSearchResult[];
  telemetry: RetrievalTelemetry;
}

interface RawChunkCandidateRow {
  id: string;
  documentId: string;
  content: string;
  sourceType: string;
  sourceId: string | null;
  title: string;
  metadata: Record<string, unknown> | null;
  score: number;
}

interface SqlFilterBuildResult {
  whereSql: string;
  params: unknown[];
}

const DEFAULT_RRF_ALPHA = 60;
const DEFAULT_BRANCH_K = 50;
const DEFAULT_RRF_N = 20;
const DEFAULT_FINAL_K = 5;

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  ARCH-D: KIẾN TRÚC TRUY XUẤT LAI 4 TẦNG KẾT HỢP LỌC SIÊU DỮ LIỆU TIẾNG VIỆT
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Tầng 1: Lọc siêu dữ liệu trước truy vấn ở cấp SQL (tenantId bắt buộc + JSONB metadata)
 *  Tầng 2: Truy xuất song song Dense (pgvector HNSW) + Sparse (PostgreSQL FTS + pg_trgm + SKU)
 *  Tầng 3: Hợp nhất xếp hạng nghịch đảo thích ứng (Query-Adaptive RRF, α = 60, Top 20)
 *          + Multi-source Diversity cho truy vấn lai (Product + Knowledge)
 *  Tầng 4: Xếp hạng lại bằng Cross-Encoder (Jina / BGE-Reranker-v2-M3 → Top 5)
 *
 *  Hỗ trợ chọn chế độ ARCH-A / ARCH-B / ARCH-C / ARCH-D để đối chứng thực nghiệm.
 */
@Injectable()
export class HybridRetrievalService {
  private readonly logger = new Logger(HybridRetrievalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddingService: ShopAIKeyEmbeddingService,
    private readonly rerankerService: RerankerService,
  ) {}

  /**
   * Thực thi quy trình truy xuất ARCH-D (hoặc baseline ARCH-A/B/C).
   */
  async search(
    tenantId: string,
    query: string,
    options: HybridSearchOptions = {},
  ): Promise<HybridSearchResponse> {
    const totalStart = Date.now();

    // Quy tắc cô lập tenant bắt buộc (Mục 3.2 bài báo ARCH-D)
    if (!tenantId || !tenantId.trim()) {
      throw new BadRequestException('Thiếu định danh tenantId hợp lệ để truy xuất dữ liệu.');
    }

    const archMode = this.resolveArchMode(options.archMode);
    const topK = Math.min(Math.max(1, options.topK ?? DEFAULT_FINAL_K), 20);
    const denseTopK = Math.min(Math.max(topK, options.denseTopK ?? DEFAULT_BRANCH_K), 100);
    const sparseTopK = Math.min(Math.max(topK, options.sparseTopK ?? DEFAULT_BRANCH_K), 100);
    const rrfTopN = Math.min(Math.max(topK, options.rrfTopN ?? DEFAULT_RRF_N), 50);
    const rrfAlpha = options.rrfAlpha ?? DEFAULT_RRF_ALPHA;

    const filterStart = Date.now();
    const analysis = analyzeVietnameseQuery(query || '');
    const rerankerStatus = this.rerankerService.getStatus();

    // Chặn chitchat để không lãng phí Embedding + Reranker API
    if (!query?.trim() || (analysis.isChitchat && !options.bypassChitchatGuard)) {
      const filterMs = Date.now() - filterStart;
      return {
        results: [],
        telemetry: {
          archMode,
          queryCategory: analysis.category,
          rawQuery: query || '',
          normalizedQuery: analysis.normalizedQuery,
          skuTokens: analysis.skuTokens,
          specTokens: analysis.specTokens,
          weights: { dense: analysis.wDense, sparse: analysis.wSparse },
          rrfAlpha,
          filterMs,
          denseMs: 0,
          sparseMs: 0,
          rrfMs: 0,
          rerankMs: 0,
          totalMs: Date.now() - totalStart,
          denseCount: 0,
          sparseCount: 0,
          fusedCount: 0,
          finalCount: 0,
          rerankApplied: false,
          rerankProvider: rerankerStatus.provider,
          rerankModel: rerankerStatus.model,
          rerankSkippedReason: !query?.trim() ? 'empty_query' : 'chitchat_skipped',
          topChunks: [],
        },
      };
    }

    // Tự động ghép ràng buộc giá trích xuất từ truy vấn nếu caller chưa truyền tường minh
    const effectiveOptions: HybridSearchOptions = {
      ...options,
      minPrice: options.minPrice ?? analysis.priceConstraint.minPrice,
      maxPrice: options.maxPrice ?? analysis.priceConstraint.maxPrice,
    };

    const filterMs = Date.now() - filterStart;

    let denseRows: RawChunkCandidateRow[] = [];
    let sparseRows: RawChunkCandidateRow[] = [];
    let denseMs = 0;
    let sparseMs = 0;

    // ── TẦNG 2: THỰC THI NHÁNH TRUY XUẤT THEO ARCH MODE ──
    if (archMode === 'ARCH-A') {
      // ARCH-A: Dense thuần (pgvector HNSW)
      const denseRes = await this.executeDenseBranch(tenantId, query, denseTopK, effectiveOptions);
      denseRows = denseRes.rows;
      denseMs = denseRes.latencyMs;
    } else if (archMode === 'ARCH-B') {
      // ARCH-B: Sparse thuần (PostgreSQL FTS + pg_trgm + SKU)
      const sparseRes = await this.executeSparseBranch(
        tenantId,
        analysis.normalizedQuery,
        analysis.ftsTsQuery,
        analysis.skuTokens,
        analysis.specTokens,
        sparseTopK,
        effectiveOptions,
      );
      sparseRows = sparseRes.rows;
      sparseMs = sparseRes.latencyMs;
    } else if (archMode === 'ARCH-C') {
      // ARCH-C: Xếp tầng tuần tự (Sparse lọc trước -> Dense xếp hạng lại tập ứng viên, fallback Dense nếu Sparse rỗng)
      const sparseRes = await this.executeSparseBranch(
        tenantId,
        analysis.normalizedQuery,
        analysis.ftsTsQuery,
        analysis.skuTokens,
        analysis.specTokens,
        sparseTopK,
        effectiveOptions,
      );
      sparseRows = sparseRes.rows;
      sparseMs = sparseRes.latencyMs;

      const restrictIds = sparseRows.length > 0 ? sparseRows.map((r) => r.id) : undefined;
      const denseRes = await this.executeDenseBranch(
        tenantId,
        query,
        topK,
        effectiveOptions,
        restrictIds,
      );
      denseRows = denseRes.rows;
      denseMs = denseRes.latencyMs;
    } else {
      // ARCH-D (Đề xuất): Thực thi SONG SONG cả hai nhánh Dense & Sparse bằng Promise.all
      const [denseRes, sparseRes] = await Promise.all([
        this.executeDenseBranch(tenantId, query, denseTopK, effectiveOptions),
        this.executeSparseBranch(
          tenantId,
          analysis.normalizedQuery,
          analysis.ftsTsQuery,
          analysis.skuTokens,
          analysis.specTokens,
          sparseTopK,
          effectiveOptions,
        ),
      ]);
      denseRows = denseRes.rows;
      denseMs = denseRes.latencyMs;
      sparseRows = sparseRes.rows;
      sparseMs = sparseRes.latencyMs;
    }

    // ── TẦNG 3: HỢP NHẤT XẾP HẠNG (RRF α = 60, Top N = 20) ──
    const rrfStart = Date.now();
    let fusedCandidates: HybridSearchResult[];

    if (archMode === 'ARCH-A') {
      fusedCandidates = denseRows.slice(0, topK).map((row, idx) => ({
        id: row.id,
        documentId: row.documentId,
        content: row.content,
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        title: row.title,
        metadata: row.metadata,
        similarity: Number(row.score),
        denseScore: Number(row.score),
        denseRank: idx + 1,
      }));
    } else if (archMode === 'ARCH-B') {
      fusedCandidates = sparseRows.slice(0, topK).map((row, idx) => ({
        id: row.id,
        documentId: row.documentId,
        content: row.content,
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        title: row.title,
        metadata: row.metadata,
        similarity: Number(row.score),
        sparseScore: Number(row.score),
        sparseRank: idx + 1,
      }));
    } else if (archMode === 'ARCH-C') {
      const sparseRankMap = new Map<string, { rank: number; score: number }>();
      sparseRows.forEach((row, idx) => {
        sparseRankMap.set(row.id, { rank: idx + 1, score: Number(row.score) });
      });
      const sourceList = denseRows.length > 0 ? denseRows : sparseRows;
      fusedCandidates = sourceList.slice(0, topK).map((row, idx) => {
        const sp = sparseRankMap.get(row.id);
        return {
          id: row.id,
          documentId: row.documentId,
          content: row.content,
          sourceType: row.sourceType,
          sourceId: row.sourceId,
          title: row.title,
          metadata: row.metadata,
          similarity: Number(row.score),
          denseScore: denseRows.length > 0 ? Number(row.score) : undefined,
          denseRank: denseRows.length > 0 ? idx + 1 : undefined,
          sparseScore: sp?.score,
          sparseRank: sp?.rank,
        };
      });
    } else {
      // ARCH-D: Thuật toán 1 — Query-Adaptive RRF
      fusedCandidates = this.computeReciprocalRankFusion(
        denseRows,
        sparseRows,
        analysis.wDense,
        analysis.wSparse,
        rrfAlpha,
        rrfTopN,
      );

      // Bảo toàn đa nguồn (Product + Knowledge/Policy) cho truy vấn lai (Nhóm 5)
      const shouldBalanceMultiSource =
        (options.enforceMultiSourceDiversity ?? true) &&
        analysis.category === 'multi_source' &&
        !options.sourceType &&
        (!options.sourceTypes || options.sourceTypes.length === 0);

      if (shouldBalanceMultiSource) {
        fusedCandidates = this.ensureMultiSourcePool(fusedCandidates, denseRows, sparseRows, rrfTopN);
      }
    }

    const rrfMs = Date.now() - rrfStart;

    // ── TẦNG 4: CROSS-ENCODER RE-RANKING (Chỉ bật ở ARCH-D) ──
    let finalResults: HybridSearchResult[] = fusedCandidates.slice(0, topK);
    let rerankMs = 0;
    let rerankApplied = false;
    let rerankProvider: RerankerProviderType = rerankerStatus.provider;
    let rerankModel = rerankerStatus.model;
    let rerankSkippedReason: string | undefined =
      archMode !== 'ARCH-D' ? `disabled_in_${archMode}` : undefined;
    let rerankTokensUsed: number | undefined;

    if (archMode === 'ARCH-D' && fusedCandidates.length > 0) {
      // Smart Gating: nếu khớp đích danh 1 mã SKU và ứng viên top 1 chứa đúng SKU đó + số ứng viên ít (<= 2) thì bỏ qua rerank
      const singleExactSkuHit =
        analysis.category === 'exact_sku' &&
        fusedCandidates.length <= 2 &&
        analysis.skuTokens.some((sku) =>
          normalizeVietnamese(fusedCandidates[0].content).includes(sku),
        );

      const rerankOutcome = await this.rerankerService.rerank(
        query,
        fusedCandidates.map((c) => ({
          id: c.id,
          content: c.content,
          score: c.rrfScore ?? c.similarity,
        })),
        topK,
        singleExactSkuHit
          ? { forceSkip: true, skipReason: 'exact_sku_fastpath' }
          : undefined,
      );

      rerankMs = rerankOutcome.latencyMs;
      rerankApplied = rerankOutcome.applied;
      rerankProvider = rerankOutcome.provider;
      rerankModel = rerankOutcome.model;
      rerankSkippedReason = rerankOutcome.skippedReason;
      rerankTokensUsed = rerankOutcome.tokensUsed;

      if (rerankOutcome.applied && rerankOutcome.results.length > 0) {
        const candidateById = new Map(fusedCandidates.map((c) => [c.id, c]));
        const maxRrf = Math.max(...fusedCandidates.map((c) => c.rrfScore ?? 0), 1e-6);
        const queryTerms = extractQueryContentTerms(query);

        finalResults = rerankOutcome.results
          .map<HybridSearchResult | null>((item) => {
            const base = candidateById.get(item.id);
            if (!base) return null;

            // Chỉ áp dụng tie-break tiêu đề/danh mục khi tìm riêng product HOẶC điểm rerank còn thấp/lấp lửng (< 0.65)
            // để không bao giờ đảo hạng tài liệu chính sách có độ tin cậy cao (vd 0.96 vs 0.85) trên câu hỏi đa nguồn
            const titleCatText = normalizeVietnamese(
              `${base.title || ''} ${typeof base.metadata?.categoryGroup === 'string' ? base.metadata.categoryGroup : ''}`,
            );
            const titleCatHit =
              base.sourceType === 'product' &&
              (options.sourceType === 'product' || item.relevanceScore < 0.65) &&
              queryTerms.some((term) => {
                const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(titleCatText);
              });

            const normRrf = (base.rrfScore ?? 0) / maxRrf;
            const blendedScore =
              options.sourceType === 'product' || item.relevanceScore < 0.65
                ? Math.min(1, item.relevanceScore * 0.8 + normRrf * 0.1 + (titleCatHit ? 0.15 : 0))
                : item.relevanceScore;

            return {
              ...base,
              rerankScore: Number(item.relevanceScore.toFixed(6)),
              similarity: Number(blendedScore.toFixed(6)),
            };
          })
          .filter((item): item is HybridSearchResult => item !== null)
          .sort((a, b) => b.similarity - a.similarity);

        // Nếu câu hỏi lai đa nguồn mà Top-K sau rerank chỉ còn 1 loại nguồn, chèn lại 1 kết quả tốt nhất của nguồn kia
        if (
          (options.enforceMultiSourceDiversity ?? true) &&
          analysis.category === 'multi_source' &&
          !options.sourceType &&
          finalResults.length >= 2
        ) {
          finalResults = this.ensureMultiSourceTopK(finalResults, fusedCandidates, topK);
        }
      }
    }

    const totalMs = Date.now() - totalStart;
    const telemetry: RetrievalTelemetry = {
      archMode,
      queryCategory: analysis.category,
      rawQuery: query,
      normalizedQuery: analysis.normalizedQuery,
      skuTokens: analysis.skuTokens,
      specTokens: analysis.specTokens,
      weights: { dense: analysis.wDense, sparse: analysis.wSparse },
      rrfAlpha,
      filterMs,
      denseMs,
      sparseMs,
      rrfMs,
      rerankMs,
      totalMs,
      denseCount: denseRows.length,
      sparseCount: sparseRows.length,
      fusedCount: fusedCandidates.length,
      finalCount: finalResults.length,
      rerankApplied,
      rerankProvider,
      rerankModel,
      rerankSkippedReason,
      rerankTokensUsed,
      topChunks: finalResults.map((r) => ({
        id: r.id,
        title: r.title,
        sourceType: r.sourceType,
        sourceId: r.sourceId,
        denseRank: r.denseRank,
        sparseRank: r.sparseRank,
        denseScore: r.denseScore !== undefined ? Number(r.denseScore.toFixed(4)) : undefined,
        sparseScore: r.sparseScore !== undefined ? Number(r.sparseScore.toFixed(4)) : undefined,
        rrfScore: r.rrfScore !== undefined ? Number(r.rrfScore.toFixed(6)) : undefined,
        rerankScore: r.rerankScore !== undefined ? Number(r.rerankScore.toFixed(4)) : undefined,
      })),
    };

    this.logger.debug(
      `[${archMode}] tenant=${tenantId} cat=${analysis.category} dense=${denseRows.length}(${denseMs}ms) sparse=${sparseRows.length}(${sparseMs}ms) rrf=${fusedCandidates.length}(${rrfMs}ms) rerank=${rerankApplied ? 'ON' : rerankSkippedReason}(${rerankMs}ms) total=${totalMs}ms`,
    );

    return { results: finalResults, telemetry };
  }

  /**
   * Tầng 1: Xây dựng mệnh đề WHERE pre-filtering cô lập tenant + lọc JSONB metadata ngay tại SQL.
   */
  private buildMetadataPreFilter(
    tenantId: string,
    options: HybridSearchOptions,
    startParamIndex: number,
  ): SqlFilterBuildResult {
    const conditions: string[] = [
      `dc."tenantId" = $${startParamIndex}`,
      `kd."tenantId" = $${startParamIndex}`,
      `kd."isActive" = true`,
    ];
    const params: unknown[] = [tenantId];
    let idx = startParamIndex + 1;

    if (options.sourceType) {
      conditions.push(`kd."sourceType" = $${idx}`);
      params.push(options.sourceType);
      idx++;
    } else if (options.sourceTypes && options.sourceTypes.length > 0) {
      conditions.push(`kd."sourceType" = ANY($${idx}::text[])`);
      params.push(options.sourceTypes);
      idx++;
    }

    // Lọc giá bán trực tiếp trên JSONB metadata cho bản ghi product (chống dirty non-numeric JSONB)
    if (options.minPrice !== undefined && options.minPrice > 0) {
      conditions.push(
        `(kd."sourceType" <> 'product' OR ((kd.metadata->>'price') ~ '^[0-9]+(\\.[0-9]+)?$' AND (kd.metadata->>'price')::numeric >= $${idx}))`,
      );
      params.push(Math.round(options.minPrice));
      idx++;
    }

    if (options.maxPrice !== undefined && options.maxPrice > 0) {
      conditions.push(
        `(kd."sourceType" <> 'product' OR ((kd.metadata->>'price') ~ '^[0-9]+(\\.[0-9]+)?$' AND (kd.metadata->>'price')::numeric <= $${idx}))`,
      );
      params.push(Math.round(options.maxPrice));
      idx++;
    }

    if (options.categoryGroup && options.categoryGroup.trim()) {
      conditions.push(
        `(kd."sourceType" <> 'product' OR COALESCE(kd.metadata->>'categoryGroup', '') ILIKE $${idx})`,
      );
      params.push(`%${options.categoryGroup.trim()}%`);
      idx++;
    }

    if (options.allowedCategories && options.allowedCategories.length > 0) {
      const catOrClauses: string[] = [];
      for (const cat of options.allowedCategories) {
        catOrClauses.push(`COALESCE(kd.metadata->>'categoryGroup', '') ILIKE $${idx}`);
        params.push(`%${cat.trim()}%`);
        idx++;
      }
      conditions.push(`(kd."sourceType" <> 'product' OR (${catOrClauses.join(' OR ')}))`);
    }

    if (options.excludeProductCodes && options.excludeProductCodes.length > 0) {
      conditions.push(
        `(kd."sourceType" <> 'product' OR NOT (COALESCE(kd.metadata->>'code', '') = ANY($${idx}::text[])))`,
      );
      params.push(options.excludeProductCodes);
      idx++;
    }

    if (options.onlyFeatured) {
      conditions.push(
        `(kd."sourceType" <> 'product' OR COALESCE((kd.metadata->>'isFeatured')::boolean, false) = true)`,
      );
    }

    return {
      whereSql: conditions.join('\n             AND '),
      params,
    };
  }

  /**
   * Tầng 2A: Nhánh Dense Semantic Search (pgvector HNSW cosine similarity).
   */
  private async executeDenseBranch(
    tenantId: string,
    query: string,
    limit: number,
    options: HybridSearchOptions,
    restrictChunkIds?: string[],
  ): Promise<{ rows: RawChunkCandidateRow[]; latencyMs: number }> {
    const start = Date.now();
    try {
      const queryVector = await this.embeddingService.embedText(query);
      if (!queryVector || queryVector.length === 0) {
        return { rows: [], latencyMs: Date.now() - start };
      }

      const vectorStr = `[${queryVector.join(',')}]`;
      const filter = this.buildMetadataPreFilter(tenantId, options, 2);
      const params: unknown[] = [vectorStr, ...filter.params];
      let nextIdx = params.length + 1;

      let extraWhere = `dc.embedding IS NOT NULL`;
      if (restrictChunkIds && restrictChunkIds.length > 0) {
        extraWhere += ` AND dc.id = ANY($${nextIdx}::text[])`;
        params.push(restrictChunkIds);
        nextIdx++;
      }

      const limitPlaceholder = `$${nextIdx}`;
      params.push(limit);

      const sql = `
        SELECT
          dc.id,
          dc."documentId",
          dc.content,
          kd."sourceType",
          kd."sourceId",
          kd.title,
          kd.metadata,
          (1 - (dc.embedding <=> $1::vector))::float8 AS score
        FROM "DocumentChunk" dc
        JOIN "KnowledgeDocument" kd ON dc."documentId" = kd.id
        WHERE ${filter.whereSql}
          AND ${extraWhere}
        ORDER BY dc.embedding <=> $1::vector ASC
        LIMIT ${limitPlaceholder};
      `;

      const rows = await this.prisma.$queryRawUnsafe<RawChunkCandidateRow[]>(sql, ...params);
      return {
        rows: Array.isArray(rows) ? rows : [],
        latencyMs: Date.now() - start,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`[ARCH-D Dense] Branch failed gracefully: ${msg}`);
      return { rows: [], latencyMs: Date.now() - start };
    }
  }

  /**
   * Tầng 2B: Nhánh Sparse Tiếng Việt (PostgreSQL FTS `ts_rank_cd` + `pg_trgm` + Exact SKU/Spec Boost).
   */
  private async executeSparseBranch(
    tenantId: string,
    normalizedQuery: string,
    ftsTsQuery: string,
    skuTokens: string[],
    specTokens: string[],
    limit: number,
    options: HybridSearchOptions,
  ): Promise<{ rows: RawChunkCandidateRow[]; latencyMs: number }> {
    const start = Date.now();
    if (!normalizedQuery && !ftsTsQuery && skuTokens.length === 0) {
      return { rows: [], latencyMs: Date.now() - start };
    }

    try {
      const filter = this.buildMetadataPreFilter(tenantId, options, 1);
      const params: unknown[] = [...filter.params];
      let idx = params.length + 1;

      // $idx = normalizedQuery (cho pg_trgm similarity)
      const normParamIdx = idx++;
      params.push(normalizedQuery);

      // $idx = ftsTsQuery (cho to_tsquery)
      const ftsParamIdx = idx++;
      params.push(ftsTsQuery || normalizedQuery.replace(/[^a-z0-9\s]/g, ' ').trim().split(/\s+/).join(' | '));

      // $idx = mảng mẫu LIKE cho exact SKU / Spec boost
      const exactPatterns = [...skuTokens, ...specTokens].map((t) => `%${t}%`);
      const exactParamIdx = idx++;
      params.push(exactPatterns);

      const limitParamIdx = idx++;
      params.push(limit);

      // Tính điểm kết hợp: FTS ts_rank_cd + Trigram similarity + Exact SKU/Spec match boost
      const sql = `
        WITH scored AS (
          SELECT
            dc.id,
            dc."documentId",
            dc.content,
            kd."sourceType",
            kd."sourceId",
            kd.title,
            kd.metadata,
            COALESCE(
              CASE
                WHEN $${ftsParamIdx} <> '' AND dc.tsv IS NOT NULL
                THEN ts_rank_cd(dc.tsv, to_tsquery('simple', $${ftsParamIdx}), 32)
                ELSE 0
              END,
              0
            )::float8 AS fts_score,
            COALESCE(
              CASE
                WHEN dc."normalizedContent" IS NOT NULL AND $${normParamIdx} <> ''
                THEN word_similarity($${normParamIdx}, dc."normalizedContent")
                ELSE 0
              END,
              0
            )::float8 AS trgm_score,
            CASE
              WHEN cardinality($${exactParamIdx}::text[]) > 0
                AND dc."normalizedContent" LIKE ANY($${exactParamIdx}::text[])
              THEN 1.0
              ELSE 0.0
            END::float8 AS exact_boost,
            CASE
              WHEN $${ftsParamIdx} <> ''
                AND kd."sourceType" = 'product'
                AND to_tsvector('simple', unaccent(lower(COALESCE(kd.title, '') || ' ' || COALESCE(kd.metadata->>'categoryGroup', '')))) @@ to_tsquery('simple', $${ftsParamIdx})
              THEN 0.8
              ELSE 0.0
            END::float8 AS title_cat_boost
          FROM "DocumentChunk" dc
          JOIN "KnowledgeDocument" kd ON dc."documentId" = kd.id
          WHERE ${filter.whereSql}
            AND (
              ($${ftsParamIdx} <> '' AND dc.tsv @@ to_tsquery('simple', $${ftsParamIdx}))
              OR (cardinality($${exactParamIdx}::text[]) > 0 AND dc."normalizedContent" LIKE ANY($${exactParamIdx}::text[]))
              OR (dc."normalizedContent" IS NOT NULL AND $${normParamIdx} <> '' AND word_similarity($${normParamIdx}, dc."normalizedContent") >= 0.25)
            )
        )
        SELECT
          id,
          "documentId",
          content,
          "sourceType",
          "sourceId",
          title,
          metadata,
          (fts_score * 0.6 + trgm_score * 0.4 + exact_boost * 1.5 + title_cat_boost)::float8 AS score
        FROM scored
        WHERE (fts_score + trgm_score + exact_boost + title_cat_boost) > 0
        ORDER BY score DESC
        LIMIT $${limitParamIdx};
      `;

      const rows = await this.prisma.$queryRawUnsafe<RawChunkCandidateRow[]>(sql, ...params);
      return {
        rows: Array.isArray(rows) ? rows : [],
        latencyMs: Date.now() - start,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`[ARCH-D Sparse] Branch failed gracefully: ${msg}`);
      return { rows: [], latencyMs: Date.now() - start };
    }
  }

  /**
   * Tầng 3: Thuật toán 1 — Reciprocal Rank Fusion (RRF) với α = 60 & trọng số thích ứng.
   * Score_RRF(d) = I(r_d > 0) * wDense / (α + r_d) + I(r_s > 0) * wSparse / (α + r_s)
   */
  computeReciprocalRankFusion(
    denseRows: RawChunkCandidateRow[],
    sparseRows: RawChunkCandidateRow[],
    wDense: number,
    wSparse: number,
    alpha: number = DEFAULT_RRF_ALPHA,
    topN: number = DEFAULT_RRF_N,
  ): HybridSearchResult[] {
    const merged = new Map<string, HybridSearchResult>();

    denseRows.forEach((row, idx) => {
      const rank = idx + 1;
      const rrfContribution = wDense / (alpha + rank);
      merged.set(row.id, {
        id: row.id,
        documentId: row.documentId,
        content: row.content,
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        title: row.title,
        metadata: row.metadata,
        similarity: rrfContribution,
        denseScore: Number(row.score),
        denseRank: rank,
        rrfScore: rrfContribution,
      });
    });

    sparseRows.forEach((row, idx) => {
      const rank = idx + 1;
      const rrfContribution = wSparse / (alpha + rank);
      const existing = merged.get(row.id);

      if (existing) {
        const totalRrf = (existing.rrfScore ?? 0) + rrfContribution;
        existing.sparseScore = Number(row.score);
        existing.sparseRank = rank;
        existing.rrfScore = totalRrf;
        existing.similarity = totalRrf;
      } else {
        merged.set(row.id, {
          id: row.id,
          documentId: row.documentId,
          content: row.content,
          sourceType: row.sourceType,
          sourceId: row.sourceId,
          title: row.title,
          metadata: row.metadata,
          similarity: rrfContribution,
          sparseScore: Number(row.score),
          sparseRank: rank,
          rrfScore: rrfContribution,
        });
      }
    });

    return Array.from(merged.values())
      .sort((a, b) => (b.rrfScore ?? 0) - (a.rrfScore ?? 0))
      .slice(0, topN);
  }

  /**
   * Đảm bảo bể ứng viên Top-N đưa vào Reranker có đủ cả nguồn `product` và nguồn tri thức chính sách/SLA
   * khi khách hỏi câu hỏi đa nguồn (Nhóm 5 bài báo ARCH-D).
   */
  private ensureMultiSourcePool(
    fused: HybridSearchResult[],
    denseRows: RawChunkCandidateRow[],
    sparseRows: RawChunkCandidateRow[],
    topN: number,
  ): HybridSearchResult[] {
    const hasProduct = fused.some((r) => r.sourceType === 'product');
    const hasKnowledge = fused.some((r) => r.sourceType !== 'product');
    if (hasProduct && hasKnowledge) return fused;

    const existingIds = new Set(fused.map((r) => r.id));
    const allRows = [...denseRows, ...sparseRows];
    const missingItems = allRows
      .filter((r) => !existingIds.has(r.id) && (hasProduct ? r.sourceType !== 'product' : r.sourceType === 'product'))
      .slice(0, 3)
      .map<HybridSearchResult>((r) => ({
        id: r.id,
        documentId: r.documentId,
        content: r.content,
        sourceType: r.sourceType,
        sourceId: r.sourceId,
        title: r.title,
        metadata: r.metadata,
        similarity: Number(r.score),
        rrfScore: 0.001,
      }));

    if (missingItems.length === 0) return fused;
    return [...fused.slice(0, Math.max(1, topN - missingItems.length)), ...missingItems];
  }

  /**
   * Bảo đảm Top-K cuối cùng gửi cho LLM giữ lại tối thiểu 1 đoạn của nguồn bổ trợ khi câu hỏi là đa nguồn.
   */
  private ensureMultiSourceTopK(
    topResults: HybridSearchResult[],
    fusedPool: HybridSearchResult[],
    topK: number,
  ): HybridSearchResult[] {
    const hasProduct = topResults.some((r) => r.sourceType === 'product');
    const hasKnowledge = topResults.some((r) => r.sourceType !== 'product');
    if (hasProduct && hasKnowledge) return topResults;

    const topIds = new Set(topResults.map((r) => r.id));
    const supplement = fusedPool.find(
      (r) => !topIds.has(r.id) && (hasProduct ? r.sourceType !== 'product' : r.sourceType === 'product'),
    );
    if (!supplement) return topResults;

    const adjusted = topResults.slice(0, Math.max(1, topK - 1));
    adjusted.push(supplement);
    return adjusted;
  }

  private resolveArchMode(override?: ArchMode): ArchMode {
    if (override) return override;
    const envMode = (process.env.ARCH_D_MODE || 'ARCH-D').trim().toUpperCase();
    if (envMode === 'ARCH-A' || envMode === 'ARCH-B' || envMode === 'ARCH-C' || envMode === 'ARCH-D') {
      return envMode;
    }
    return 'ARCH-D';
  }
}

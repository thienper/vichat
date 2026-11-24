import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HybridRetrievalService } from '../vector-store/hybrid-retrieval.service';
import { ShopAIKeyEmbeddingService } from '../vector-store/shopaikey-embedding.service';
import { RerankerService } from '../vector-store/reranker.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('HybridRetrievalService (ARCH-D 4-Layer Architecture)', () => {
  let service: HybridRetrievalService;

  const mockPrisma = {
    $queryRawUnsafe: jest.fn(),
  };

  const mockEmbedding = {
    embedText: jest.fn(),
  };

  const mockReranker = {
    getStatus: jest.fn().mockReturnValue({
      provider: 'jina',
      model: 'jina-reranker-v2-base-multilingual',
      configured: true,
      timeoutMs: 1500,
    }),
    rerank: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HybridRetrievalService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ShopAIKeyEmbeddingService, useValue: mockEmbedding },
        { provide: RerankerService, useValue: mockReranker },
      ],
    }).compile();

    service = module.get<HybridRetrievalService>(HybridRetrievalService);
  });

  it('should reject empty tenantId to enforce strict tenant isolation (ARCH-D Section 3.2)', async () => {
    await expect(service.search('', 'mẫu TP-PH-004')).rejects.toThrow(BadRequestException);
    expect(mockPrisma.$queryRawUnsafe).not.toHaveBeenCalled();
  });

  it('should skip DB and Reranker for chitchat queries unless bypassed', async () => {
    const res = await service.search('tenant-1', 'ok em');
    expect(res.results).toEqual([]);
    expect(res.telemetry.queryCategory).toBe('chitchat');
    expect(res.telemetry.rerankSkippedReason).toBe('chitchat_skipped');
    expect(mockPrisma.$queryRawUnsafe).not.toHaveBeenCalled();
    expect(mockReranker.rerank).not.toHaveBeenCalled();
  });

  it('should execute parallel Dense + Sparse, compute RRF (alpha=60), and rerank in ARCH-D mode', async () => {
    mockEmbedding.embedText.mockResolvedValue(new Array(1536).fill(0.02));

    // Order-independent mock for parallel Promise.all([Dense, Sparse])
    const denseRows = [
      {
        id: 'chunk-policy-generic',
        documentId: 'doc-p1',
        content: 'Bảo hành 1 đổi 1 lỗi NSX',
        sourceType: 'file',
        sourceId: null,
        title: 'Chính sách bảo hành',
        metadata: null,
        score: 0.85,
      },
      {
        id: 'chunk-sku',
        documentId: 'doc-sku',
        content: 'Mã sản phẩm: TP-PH-004 — Tai nghe chống ồn',
        sourceType: 'product',
        sourceId: 'prod-4',
        title: 'Tai nghe TP-PH-004',
        metadata: { code: 'TP-PH-004', price: 890000 },
        score: 0.72,
      },
    ];
    const sparseRows = [
      {
        id: 'chunk-sku',
        documentId: 'doc-sku',
        content: 'Mã sản phẩm: TP-PH-004 — Tai nghe chống ồn',
        sourceType: 'product',
        sourceId: 'prod-4',
        title: 'Tai nghe TP-PH-004',
        metadata: { code: 'TP-PH-004', price: 890000 },
        score: 2.1,
      },
      {
        id: 'chunk-drop-exclusion',
        documentId: 'doc-p2',
        content: 'Không áp dụng đổi trả với lỗi rơi vỡ do người dùng',
        sourceType: 'file',
        sourceId: null,
        title: 'Điều khoản loại trừ',
        metadata: null,
        score: 1.4,
      },
    ];

    mockPrisma.$queryRawUnsafe.mockImplementation((sql: string) =>
      Promise.resolve(sql.includes('dc.embedding <=>') ? denseRows : sparseRows),
    );

    mockReranker.rerank.mockResolvedValue({
      provider: 'jina',
      model: 'jina-reranker-v2-base-multilingual',
      applied: true,
      latencyMs: 95,
      tokensUsed: 110,
      results: [
        { id: 'chunk-drop-exclusion', relevanceScore: 0.94, originalIndex: 2 },
        { id: 'chunk-sku', relevanceScore: 0.88, originalIndex: 0 },
      ],
    });

    const response = await service.search(
      'tenant-1',
      'Mẫu TP-PH-004 bị rơi vỡ màn hình có được bảo hành đổi trả không?',
      { topK: 5, archMode: 'ARCH-D' },
    );

    expect(mockPrisma.$queryRawUnsafe).toHaveBeenCalledTimes(2);
    // Verify tenant isolation condition in BOTH parallel branches regardless of execution order
    const executedSqls = mockPrisma.$queryRawUnsafe.mock.calls.map((c) => c[0] as string);
    const denseSql = executedSqls.find((s) => s.includes('dc.embedding <=>'));
    const sparseSql = executedSqls.find((s) => s.includes('to_tsquery'));
    expect(denseSql).toContain('dc."tenantId" = $2');
    expect(sparseSql).toContain('dc."tenantId" = $1');

    expect(response.telemetry.archMode).toBe('ARCH-D');
    expect(response.telemetry.queryCategory).toBe('multi_source');
    expect(response.telemetry.rerankApplied).toBe(true);
    expect(response.telemetry.rerankMs).toBe(95);
    expect(response.results.map((r) => r.id)).toEqual(['chunk-drop-exclusion', 'chunk-sku']);
  });

  it('should compute exact RRF score formula (alpha = 60)', () => {
    const dense = [
      { id: 'A', documentId: 'dA', content: 'A', sourceType: 'product', sourceId: '1', title: 'A', metadata: null, score: 0.9 },
      { id: 'B', documentId: 'dB', content: 'B', sourceType: 'product', sourceId: '2', title: 'B', metadata: null, score: 0.8 },
    ];
    const sparse = [
      { id: 'B', documentId: 'dB', content: 'B', sourceType: 'product', sourceId: '2', title: 'B', metadata: null, score: 2.0 },
      { id: 'C', documentId: 'dC', content: 'C', sourceType: 'file', sourceId: null, title: 'C', metadata: null, score: 1.5 },
    ];

    const fused = service.computeReciprocalRankFusion(dense, sparse, 0.5, 0.5, 60, 10);
    // B appears at rank 2 in dense (0.5/62) + rank 1 in sparse (0.5/61) => highest
    expect(fused[0].id).toBe('B');
    expect(fused[0].rrfScore).toBeCloseTo(0.5 / 62 + 0.5 / 61, 8);
    expect(fused[0].denseRank).toBe(2);
    expect(fused[0].sparseRank).toBe(1);
  });

  it('should gracefully degrade to Sparse results if Dense embedding provider throws', async () => {
    mockEmbedding.embedText.mockRejectedValue(new Error('Embedding service down'));
    mockPrisma.$queryRawUnsafe.mockResolvedValueOnce([
      {
        id: 'chunk-sku-only',
        documentId: 'doc-sku',
        content: 'Mã TP-PH-004 giá 500.000đ',
        sourceType: 'product',
        sourceId: 'prod-1',
        title: 'TP-PH-004',
        metadata: { code: 'TP-PH-004', price: 500000 },
        score: 2.3,
      },
    ]);
    mockReranker.rerank.mockResolvedValue({
      provider: 'jina',
      model: 'jina-reranker-v2-base-multilingual',
      applied: false,
      skippedReason: 'exact_sku_fastpath',
      latencyMs: 0,
      results: [{ id: 'chunk-sku-only', relevanceScore: 0.01, originalIndex: 0 }],
    });

    const res = await service.search('tenant-1', 'Mã TP-PH-004', { archMode: 'ARCH-D' });
    expect(res.results).toHaveLength(1);
    expect(res.results[0].id).toBe('chunk-sku-only');
    expect(res.telemetry.denseCount).toBe(0);
    expect(res.telemetry.sparseCount).toBe(1);
  });

  it('should inject SQL JSONB pre-filtering clauses for minPrice, maxPrice, and excludeProductCodes', async () => {
    mockEmbedding.embedText.mockResolvedValue(new Array(1536).fill(0.01));
    mockPrisma.$queryRawUnsafe.mockResolvedValue([]);

    await service.search('tenant-1', 'tai nghe chống ồn', {
      archMode: 'ARCH-A',
      sourceType: 'product',
      minPrice: 500_000,
      maxPrice: 2_000_000,
      excludeProductCodes: ['TP-PH-001'],
    });

    const sql = mockPrisma.$queryRawUnsafe.mock.calls[0][0] as string;
    expect(sql).toContain(`kd."sourceType" = $3`);
    expect(sql).toContain(`(kd.metadata->>'price')::numeric >=`);
    expect(sql).toContain(`(kd.metadata->>'price')::numeric <=`);
    expect(sql).toContain(`COALESCE(kd.metadata->>'code', '') = ANY`);
  });
});

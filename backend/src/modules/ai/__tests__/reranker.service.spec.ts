import { RerankerService } from '../vector-store/reranker.service';

describe('RerankerService (ARCH-D Layer 4)', () => {
  let service: RerankerService;
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.RERANKER_PROVIDER;
    delete process.env.RERANKER_MODEL;
    delete process.env.JINA_API_KEY;
    delete process.env.SILICONFLOW_API_KEY;
    delete process.env.COHERE_API_KEY;
    delete process.env.RERANKER_BASE_URL;
    service = new RerankerService();
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('should skip reranking and fall back to RRF when provider is none', async () => {
    process.env.RERANKER_PROVIDER = 'none';
    const candidates = [
      { id: 'c1', content: 'Doc 1', score: 0.9 },
      { id: 'c2', content: 'Doc 2', score: 0.7 },
    ];

    const out = await service.rerank('test query', candidates, 2);
    expect(out.applied).toBe(false);
    expect(out.skippedReason).toBe('provider_disabled');
    expect(out.results.map((r) => r.id)).toEqual(['c1', 'c2']);
  });

  it('should skip API call when only 1 candidate exists (Smart Gating)', async () => {
    process.env.RERANKER_PROVIDER = 'jina';
    process.env.JINA_API_KEY = 'jina_test_key';
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const out = await service.rerank('test', [{ id: 'c1', content: 'Only one', score: 0.5 }], 5);
    expect(out.applied).toBe(false);
    expect(out.skippedReason).toBe('insufficient_candidates');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should call Jina Reranker API and reorder candidates by relevance_score', async () => {
    process.env.RERANKER_PROVIDER = 'jina';
    process.env.JINA_API_KEY = 'jina_test_key';
    process.env.RERANKER_MODEL = 'jina-reranker-v2-base-multilingual';

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        usage: { total_tokens: 120 },
        results: [
          { index: 1, relevance_score: 0.92 },
          { index: 0, relevance_score: 0.31 },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const candidates = [
      { id: 'doc-warranty', content: 'Bảo hành 1 đổi 1 lỗi NSX', score: 0.016 },
      { id: 'doc-drop', content: 'Không đổi trả lỗi rơi vỡ do người dùng', score: 0.012 },
    ];

    const out = await service.rerank('Rơi vỡ màn hình có đổi 1-1 không?', candidates, 2);

    expect(out.applied).toBe(true);
    expect(out.provider).toBe('jina');
    expect(out.tokensUsed).toBe(120);
    expect(out.results[0].id).toBe('doc-drop');
    expect(out.results[0].relevanceScore).toBeCloseTo(0.92);
    expect(out.results[1].id).toBe('doc-warranty');
  });

  it('should gracefully fall back to RRF order on HTTP error or network timeout', async () => {
    process.env.RERANKER_PROVIDER = 'siliconflow';
    process.env.SILICONFLOW_API_KEY = 'sf_test_key';

    global.fetch = jest.fn().mockRejectedValue(
      Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }),
    ) as unknown as typeof fetch;

    const candidates = [
      { id: 'c1', content: 'First RRF', score: 0.016 },
      { id: 'c2', content: 'Second RRF', score: 0.015 },
    ];

    const out = await service.rerank('pin dự phòng', candidates, 2);
    expect(out.applied).toBe(false);
    expect(out.skippedReason).toBe('timeout_fallback');
    expect(out.results.map((r) => r.id)).toEqual(['c1', 'c2']);
  });
});

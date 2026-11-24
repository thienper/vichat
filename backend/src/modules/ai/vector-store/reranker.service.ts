import { Injectable, Logger } from '@nestjs/common';

export type RerankerProviderType = 'jina' | 'siliconflow' | 'cohere' | 'local' | 'none';

export interface RerankCandidate {
  id: string;
  content: string;
  score: number;
}

export interface RerankScoredItem {
  id: string;
  relevanceScore: number;
  originalIndex: number;
}

export interface RerankOutcome {
  provider: RerankerProviderType;
  model: string;
  applied: boolean;
  skippedReason?: string;
  latencyMs: number;
  tokensUsed?: number;
  results: RerankScoredItem[];
}

export interface RerankerStatus {
  provider: RerankerProviderType;
  model: string;
  configured: boolean;
  timeoutMs: number;
}

interface ProviderRerankResponseItem {
  index: number;
  relevance_score: number;
}

interface ProviderRerankResponse {
  results?: ProviderRerankResponseItem[];
  usage?: {
    total_tokens?: number;
  };
}

/**
 * ════════════════════════════════════════════════════════════════════════════
 *  ARCH-D TẦNG 4: CROSS-ENCODER RE-RANKING SERVICE
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Hỗ trợ đa nhà cung cấp qua biến môi trường (.env):
 *    - `jina`        : Jina AI (`jina-reranker-v2-base-multilingual`, free 10M tokens)
 *    - `siliconflow` : SiliconFlow (`BAAI/bge-reranker-v2-m3`, khớp 100% bài báo ARCH-D)
 *    - `cohere`      : Cohere Rerank API (`rerank-v3.5` / `rerank-multilingual-v3.0`)
 *    - `local`       : Self-hosted TEI / ONNX sidecar (`RERANKER_BASE_URL`)
 *    - `none`        : Tắt reranker, trả nguyên thứ tự RRF
 *
 *  Đảm bảo production-safe:
 *    - Smart Gating: tự bỏ qua nếu <= 1 ứng viên hoặc không có key.
 *    - Timeout chặt (`RERANKER_TIMEOUT_MS`, mặc định 1500ms) + Graceful Fallback về RRF.
 */
@Injectable()
export class RerankerService {
  private readonly logger = new Logger(RerankerService.name);

  getStatus(): RerankerStatus {
    const provider = this.resolveProvider();
    const model = this.resolveModel(provider);
    const timeoutMs = this.resolveTimeoutMs();
    const configured = this.isProviderConfigured(provider);

    return { provider, model, configured, timeoutMs };
  }

  /**
   * Xếp hạng lại danh sách ứng viên Top-N sau RRF bằng Cross-Encoder, chọn Top-K.
   * Luôn trả về kết quả hợp lệ (fallback mượt về thứ tự RRF nếu tắt/lỗi/timeout).
   */
  async rerank(
    query: string,
    candidates: RerankCandidate[],
    topK = 5,
    options?: { forceSkip?: boolean; skipReason?: string },
  ): Promise<RerankOutcome> {
    const startTime = Date.now();
    const provider = this.resolveProvider();
    const model = this.resolveModel(provider);

    if (!candidates || candidates.length === 0) {
      return {
        provider,
        model,
        applied: false,
        skippedReason: 'empty_candidates',
        latencyMs: Date.now() - startTime,
        results: [],
      };
    }

    const fallbackResults = this.buildFallbackOrder(candidates, topK);

    if (options?.forceSkip) {
      return {
        provider,
        model,
        applied: false,
        skippedReason: options.skipReason || 'forced_skip',
        latencyMs: Date.now() - startTime,
        results: fallbackResults,
      };
    }

    if (provider === 'none') {
      return {
        provider,
        model,
        applied: false,
        skippedReason: 'provider_disabled',
        latencyMs: Date.now() - startTime,
        results: fallbackResults,
      };
    }

    // Smart Gating: chỉ 1 ứng viên thì không cần gọi API tốn tiền & độ trễ
    if (candidates.length <= 1) {
      return {
        provider,
        model,
        applied: false,
        skippedReason: 'insufficient_candidates',
        latencyMs: Date.now() - startTime,
        results: fallbackResults,
      };
    }

    if (!this.isProviderConfigured(provider)) {
      return {
        provider,
        model,
        applied: false,
        skippedReason: 'missing_api_key',
        latencyMs: Date.now() - startTime,
        results: fallbackResults,
      };
    }

    const effectiveTopK = Math.min(Math.max(1, topK), candidates.length);
    const documents = candidates.map((c) => c.content.slice(0, 1800));
    const timeoutMs = this.resolveTimeoutMs();

    try {
      const { endpoint, headers, body } = this.buildRequestPayload(
        provider,
        model,
        query,
        documents,
        effectiveTopK,
      );

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        this.logger.warn(
          `[ARCH-D Reranker] ${provider} returned HTTP ${response.status}: ${errText.slice(0, 200)}. Falling back to RRF.`,
        );
        return {
          provider,
          model,
          applied: false,
          skippedReason: `http_${response.status}`,
          latencyMs: Date.now() - startTime,
          results: fallbackResults,
        };
      }

      const data = (await response.json()) as ProviderRerankResponse;
      const items = Array.isArray(data.results) ? data.results : [];

      if (items.length === 0) {
        this.logger.warn(`[ARCH-D Reranker] ${provider} returned empty results. Falling back to RRF.`);
        return {
          provider,
          model,
          applied: false,
          skippedReason: 'empty_api_response',
          latencyMs: Date.now() - startTime,
          results: fallbackResults,
        };
      }

      const scored: RerankScoredItem[] = items
        .filter((item) => item.index >= 0 && item.index < candidates.length)
        .map((item) => ({
          id: candidates[item.index].id,
          relevanceScore: Number(item.relevance_score ?? 0),
          originalIndex: item.index,
        }))
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, effectiveTopK);

      if (scored.length === 0) {
        return {
          provider,
          model,
          applied: false,
          skippedReason: 'invalid_indices',
          latencyMs: Date.now() - startTime,
          results: fallbackResults,
        };
      }

      return {
        provider,
        model,
        applied: true,
        latencyMs: Date.now() - startTime,
        tokensUsed: data.usage?.total_tokens,
        results: scored,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || /timeout|abort/i.test(msg));
      this.logger.warn(
        `[ARCH-D Reranker] ${provider} failed (${isTimeout ? 'timeout' : msg}). Gracefully falling back to RRF.`,
      );
      return {
        provider,
        model,
        applied: false,
        skippedReason: isTimeout ? 'timeout_fallback' : 'network_error_fallback',
        latencyMs: Date.now() - startTime,
        results: fallbackResults,
      };
    }
  }

  private resolveProvider(): RerankerProviderType {
    const raw = (process.env.RERANKER_PROVIDER || '').trim().toLowerCase();
    if (raw === 'jina' || raw === 'siliconflow' || raw === 'cohere' || raw === 'local' || raw === 'none') {
      return raw;
    }
    // Tự động chọn nếu đã có key trong env
    if (process.env.JINA_API_KEY) return 'jina';
    if (process.env.SILICONFLOW_API_KEY) return 'siliconflow';
    if (process.env.COHERE_API_KEY) return 'cohere';
    if (process.env.RERANKER_BASE_URL) return 'local';
    return 'none';
  }

  private resolveModel(provider: RerankerProviderType): string {
    const custom = (process.env.RERANKER_MODEL || '').trim();
    if (custom) return custom;

    switch (provider) {
      case 'jina':
        return 'jina-reranker-v2-base-multilingual';
      case 'siliconflow':
        return 'BAAI/bge-reranker-v2-m3';
      case 'cohere':
        return 'rerank-v3.5';
      case 'local':
        return 'BAAI/bge-reranker-v2-m3';
      case 'none':
      default:
        return 'none';
    }
  }

  private resolveTimeoutMs(): number {
    const parsed = Number(process.env.RERANKER_TIMEOUT_MS || '1500');
    if (Number.isNaN(parsed) || parsed < 300) return 1500;
    return Math.min(parsed, 10000);
  }

  private isProviderConfigured(provider: RerankerProviderType): boolean {
    switch (provider) {
      case 'jina':
        return Boolean(process.env.JINA_API_KEY?.trim());
      case 'siliconflow':
        return Boolean(process.env.SILICONFLOW_API_KEY?.trim());
      case 'cohere':
        return Boolean(process.env.COHERE_API_KEY?.trim());
      case 'local':
        return Boolean(process.env.RERANKER_BASE_URL?.trim());
      case 'none':
      default:
        return false;
    }
  }

  private buildRequestPayload(
    provider: RerankerProviderType,
    model: string,
    query: string,
    documents: string[],
    topN: number,
  ): { endpoint: string; headers: Record<string, string>; body: Record<string, unknown> } {
    switch (provider) {
      case 'jina':
        return {
          endpoint: process.env.JINA_RERANK_URL || 'https://api.jina.ai/v1/rerank',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.JINA_API_KEY?.trim() || ''}`,
          },
          body: {
            model,
            query,
            documents,
            top_n: topN,
            return_documents: false,
          },
        };

      case 'siliconflow':
        return {
          endpoint: process.env.SILICONFLOW_RERANK_URL || 'https://api.siliconflow.cn/v1/rerank',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.SILICONFLOW_API_KEY?.trim() || ''}`,
          },
          body: {
            model,
            query,
            documents,
            top_n: topN,
            return_documents: false,
          },
        };

      case 'cohere':
        return {
          endpoint: process.env.COHERE_RERANK_URL || 'https://api.cohere.com/v2/rerank',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.COHERE_API_KEY?.trim() || ''}`,
          },
          body: {
            model,
            query,
            documents,
            top_n: topN,
          },
        };

      case 'local':
      default: {
        const baseUrl = (process.env.RERANKER_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
        return {
          endpoint: `${baseUrl}/rerank`,
          headers: { 'Content-Type': 'application/json' },
          body: {
            model,
            query,
            documents,
            top_n: topN,
          },
        };
      }
    }
  }

  private buildFallbackOrder(candidates: RerankCandidate[], topK: number): RerankScoredItem[] {
    return candidates.slice(0, topK).map((c, idx) => ({
      id: c.id,
      relevanceScore: c.score,
      originalIndex: idx,
    }));
  }
}

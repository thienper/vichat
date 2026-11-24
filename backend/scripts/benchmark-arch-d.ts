/**
 * ════════════════════════════════════════════════════════════════════════════
 *  ARCH-D BENCHMARK & TENANT-ISOLATION VERIFICATION SCRIPT
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Chạy thực nghiệm đối chứng trực tiếp trên dữ liệu thật của PostgreSQL + pgvector
 *  + FTS tiếng Việt + Jina/BGE Cross-Encoder Reranker cho cả 4 cấu hình:
 *    - ARCH-A: Dense thuần (pgvector HNSW)
 *    - ARCH-B: Sparse thuần (PostgreSQL FTS + unaccent + pg_trgm + SKU)
 *    - ARCH-C: Xếp tầng tuần tự (Sparse -> Dense)
 *    - ARCH-D: Truy xuất lai song song + Adaptive RRF (α=60) + Cross-Encoder Rerank
 *
 *  Cách chạy:
 *    cd backend
 *    npx ts-node scripts/benchmark-arch-d.ts
 *    npx ts-node scripts/benchmark-arch-d.ts --dataset path/to/custom_500_queries.json
 *
 *  Đầu ra:
 *    - backend/benchmark-results/arch-d-benchmark.json (nhật ký thực nghiệm đầy đủ)
 *    - backend/benchmark-results/arch-d-benchmark.md   (bảng tổng hợp đưa thẳng vào bài báo)
 */
import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from '../src/infra/prisma.service';
import { ShopAIKeyEmbeddingService } from '../src/modules/ai/vector-store/shopaikey-embedding.service';
import { RerankerService } from '../src/modules/ai/vector-store/reranker.service';
import {
  ArchMode,
  HybridRetrievalService,
  RetrievalTelemetry,
} from '../src/modules/ai/vector-store/hybrid-retrieval.service';

interface BenchmarkQueryCase {
  id: string;
  group: 'exact_sku' | 'spec_constraint' | 'semantic' | 'vietnamese_abbr' | 'multi_source';
  query: string;
  relevantDocIds: string[];
  description?: string;
}

interface ModeMetrics {
  archMode: ArchMode;
  totalQueries: number;
  hitAt1: number;
  hitAt5: number;
  hitAt10: number;
  precisionAt5: number;
  mrrAt10: number;
  ndcgAt10: number;
  avgFilterMs: number;
  avgDenseMs: number;
  avgSparseMs: number;
  avgRrfMs: number;
  avgRerankMs: number;
  avgTotalMs: number;
  p50TotalMs: number;
  p95TotalMs: number;
}

interface QueryRunLog {
  queryId: string;
  group: string;
  query: string;
  relevantDocIds: string[];
  returnedDocIds: string[];
  hitAt1: number;
  hitAt5: number;
  hitAt10: number;
  precisionAt5: number;
  mrrAt10: number;
  ndcgAt10: number;
  telemetry: RetrievalTelemetry;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Number((values.reduce((acc, v) => acc + v, 0) / values.length).toFixed(2));
}

function computeNdcgAtK(returnedDocIds: string[], relevantSet: Set<string>, k: number): number {
  const seen = new Set<string>();
  const uniqueReturned: string[] = [];
  for (const id of returnedDocIds) {
    if (!seen.has(id)) {
      seen.add(id);
      uniqueReturned.push(id);
    }
    if (uniqueReturned.length >= k) break;
  }

  let dcg = 0;
  uniqueReturned.forEach((docId, idx) => {
    if (relevantSet.has(docId)) {
      dcg += 1 / Math.log2(idx + 2);
    }
  });

  const idealHits = Math.min(relevantSet.size, k);
  let idcg = 0;
  for (let i = 0; i < idealHits; i++) {
    idcg += 1 / Math.log2(i + 2);
  }

  return idcg > 0 ? dcg / idcg : 0;
}

function computeMrrAtK(returnedDocIds: string[], relevantSet: Set<string>, k: number): number {
  const seen = new Set<string>();
  let rank = 0;
  for (const docId of returnedDocIds) {
    if (seen.has(docId)) continue;
    seen.add(docId);
    rank++;
    if (rank > k) break;
    if (relevantSet.has(docId)) {
      return 1 / rank;
    }
  }
  return 0;
}

async function buildAutoEvaluationSuite(
  prisma: PrismaClient,
  tenantId: string,
): Promise<BenchmarkQueryCase[]> {
  const docs = await prisma.knowledgeDocument.findMany({
    where: { tenantId, isActive: true },
    select: {
      id: true,
      title: true,
      sourceType: true,
      sourceId: true,
      content: true,
      metadata: true,
    },
    take: 100,
  });

  const productDocs = docs.filter((d) => d.sourceType === 'product');
  const policyDocs = docs.filter((d) => d.sourceType !== 'product');
  const cases: BenchmarkQueryCase[] = [];

  // Nhóm 1: Định danh chính xác (SKU)
  for (const doc of productDocs.slice(0, 5)) {
    const meta = (doc.metadata || {}) as { code?: string };
    if (meta.code) {
      cases.push({
        id: `sku-${meta.code}`,
        group: 'exact_sku',
        query: `Shop ơi mã ${meta.code} giá bao nhiêu và còn hàng không?`,
        relevantDocIds: [doc.id],
        description: `Truy vấn mã SKU chính xác ${meta.code}`,
      });
    }
  }

  // Nhóm 2: Ràng buộc thông số kỹ thuật / giá
  for (const doc of productDocs.slice(5, 9)) {
    const meta = (doc.metadata || {}) as { price?: number; categoryGroup?: string };
    const priceCap = meta.price && meta.price > 0 ? Math.ceil((meta.price * 1.15) / 100000) * 100000 : undefined;
    const priceHint = priceCap ? ` dưới ${(priceCap / 1_000_000).toFixed(1)} triệu` : '';
    cases.push({
      id: `spec-${doc.id.slice(0, 6)}`,
      group: 'spec_constraint',
      query: `Tìm ${doc.title.split(' ').slice(0, 4).join(' ')}${priceHint}`,
      relevantDocIds: [doc.id],
      description: `Lọc sản phẩm kèm ràng buộc giá/tên`,
    });
  }

  // Nhóm 3: Diễn đạt ngữ nghĩa gián tiếp
  for (const doc of productDocs.slice(9, 12)) {
    const meta = (doc.metadata || {}) as { categoryGroup?: string };
    cases.push({
      id: `sem-${doc.id.slice(0, 6)}`,
      group: 'semantic',
      query: `Tư vấn giúp mình dòng ${meta.categoryGroup || doc.title} dùng bền, chất lượng tốt`,
      relevantDocIds: [doc.id],
      description: `Diễn đạt gián tiếp theo nhu cầu sử dụng`,
    });
  }

  // Nhóm 4: Viết tắt & từ ghép tiếng Việt (chính sách / bảo hành / vận chuyển)
  if (policyDocs.length > 0) {
    const policyIds = policyDocs.map((d) => d.id);
    cases.push(
      {
        id: 'abbr-bh',
        group: 'vietnamese_abbr',
        query: 'chinh sach bh 1 doi 1 va doi tra ben minh nhu the nao?',
        relevantDocIds: policyIds,
        description: 'Tiếng Việt không dấu + viết tắt bh',
      },
      {
        id: 'abbr-ship',
        group: 'vietnamese_abbr',
        query: 'phi ship va thoi gian giao hang cod mat may ngay?',
        relevantDocIds: policyIds,
        description: 'Viết tắt ship/cod không dấu',
      },
      {
        id: 'abbr-sla',
        group: 'vietnamese_abbr',
        query: 'quy trinh xu ly khieu nai va ho tro ky thuat',
        relevantDocIds: policyIds,
        description: 'Từ ghép nghiệp vụ bảo hành / khiếu nại',
      },
    );
  }

  // Nhóm 5: Truy vấn lai đa nguồn (Product + Policy)
  if (productDocs.length > 0 && policyDocs.length > 0) {
    const p1 = productDocs[0];
    const p2 = productDocs[1] || productDocs[0];
    const code1 = ((p1.metadata || {}) as { code?: string }).code || p1.title;
    const code2 = ((p2.metadata || {}) as { code?: string }).code || p2.title;
    const policyIds = policyDocs.map((d) => d.id);

    cases.push(
      {
        id: 'multi-1',
        group: 'multi_source',
        query: `Mẫu ${code1} giá bao nhiêu và chính sách bảo hành đổi trả thế nào?`,
        relevantDocIds: [p1.id, ...policyIds],
        description: 'Câu hỏi lai SKU + Chính sách bảo hành',
      },
      {
        id: 'multi-2',
        group: 'multi_source',
        query: `Mua ${code2} có freeship và thanh toán COD không em?`,
        relevantDocIds: [p2.id, ...policyIds],
        description: 'Câu hỏi lai Sản phẩm + Chính sách giao hàng COD',
      },
    );
  }

  return cases;
}

async function runTenantIsolationAudit(
  retrieval: HybridRetrievalService,
  targetTenantId: string,
  sampleQuery: string,
): Promise<{ passed: boolean; leakedCount: number; testedModes: ArchMode[] }> {
  const fakeTenantId = '00000000-0000-0000-0000-isolation-test';
  const modes: ArchMode[] = ['ARCH-A', 'ARCH-B', 'ARCH-C', 'ARCH-D'];
  let leakedCount = 0;

  for (const mode of modes) {
    const res = await retrieval.search(fakeTenantId, sampleQuery, {
      topK: 10,
      archMode: mode,
      bypassChitchatGuard: true,
    });
    if (res.results.length > 0) {
      leakedCount += res.results.length;
    }
  }

  // Xác minh tenant hợp lệ vẫn truy xuất được bình thường
  const validRes = await retrieval.search(targetTenantId, sampleQuery, {
    topK: 5,
    archMode: 'ARCH-D',
    bypassChitchatGuard: true,
  });

  return {
    passed: leakedCount === 0 && validRes.results.length > 0,
    leakedCount,
    testedModes: modes,
  };
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  const embeddingService = new ShopAIKeyEmbeddingService();
  const rerankerService = new RerankerService();
  const retrieval = new HybridRetrievalService(
    prisma as unknown as PrismaService,
    embeddingService,
    rerankerService,
  );

  // 1. Chọn tenant có nhiều DocumentChunk nhất
  const tenantStats = await prisma.$queryRawUnsafe<Array<{ tenantId: string; cnt: number }>>(
    `SELECT "tenantId", count(*)::int AS cnt FROM "DocumentChunk" GROUP BY "tenantId" ORDER BY cnt DESC LIMIT 1;`,
  );
  if (tenantStats.length === 0) {
    throw new Error('Không tìm thấy DocumentChunk nào trong DB để chạy benchmark.');
  }
  const tenantId = tenantStats[0].tenantId;

  // 2. Nạp dataset từ --dataset hoặc tự sinh từ DB thực tế
  const datasetArgIdx = process.argv.indexOf('--dataset');
  let cases: BenchmarkQueryCase[];
  if (datasetArgIdx !== -1 && process.argv[datasetArgIdx + 1]) {
    const datasetPath = path.resolve(process.argv[datasetArgIdx + 1]);
    cases = JSON.parse(fs.readFileSync(datasetPath, 'utf-8')) as BenchmarkQueryCase[];
  } else {
    cases = await buildAutoEvaluationSuite(prisma, tenantId);
  }

  process.stdout.write(
    `\n=== ARCH-D BENCHMARK ===\nTenant: ${tenantId} (${tenantStats[0].cnt} chunks) | Queries: ${cases.length} | Reranker: ${JSON.stringify(rerankerService.getStatus())}\n\n`,
  );

  const modes: ArchMode[] = ['ARCH-A', 'ARCH-B', 'ARCH-C', 'ARCH-D'];
  const summaryByMode: ModeMetrics[] = [];
  const logsByMode: Record<string, QueryRunLog[]> = {};

  for (const mode of modes) {
    const modeLogs: QueryRunLog[] = [];

    for (const c of cases) {
      const { results, telemetry } = await retrieval.search(tenantId, c.query, {
        topK: 10,
        archMode: mode,
        bypassChitchatGuard: true,
      });

      const relevantSet = new Set(c.relevantDocIds);
      const returnedDocIds = results.map((r) => r.documentId);
      const uniqueTop5 = Array.from(new Set(returnedDocIds)).slice(0, 5);
      const uniqueTop10 = Array.from(new Set(returnedDocIds)).slice(0, 10);

      const hitAt1 = uniqueTop5.length > 0 && relevantSet.has(uniqueTop5[0]) ? 1 : 0;
      const hitAt5 = uniqueTop5.some((id) => relevantSet.has(id)) ? 1 : 0;
      const hitAt10 = uniqueTop10.some((id) => relevantSet.has(id)) ? 1 : 0;
      const precisionAt5 =
        uniqueTop5.length > 0
          ? uniqueTop5.filter((id) => relevantSet.has(id)).length / Math.min(5, uniqueTop5.length)
          : 0;
      const mrrAt10 = computeMrrAtK(returnedDocIds, relevantSet, 10);
      const ndcgAt10 = computeNdcgAtK(returnedDocIds, relevantSet, 10);

      modeLogs.push({
        queryId: c.id,
        group: c.group,
        query: c.query,
        relevantDocIds: c.relevantDocIds,
        returnedDocIds: uniqueTop10,
        hitAt1,
        hitAt5,
        hitAt10,
        precisionAt5,
        mrrAt10,
        ndcgAt10,
        telemetry,
      });
    }

    logsByMode[mode] = modeLogs;
    const totalMsList = modeLogs.map((l) => l.telemetry.totalMs);

    summaryByMode.push({
      archMode: mode,
      totalQueries: modeLogs.length,
      hitAt1: Number(((modeLogs.reduce((s, l) => s + l.hitAt1, 0) / modeLogs.length) * 100).toFixed(1)),
      hitAt5: Number(((modeLogs.reduce((s, l) => s + l.hitAt5, 0) / modeLogs.length) * 100).toFixed(1)),
      hitAt10: Number(((modeLogs.reduce((s, l) => s + l.hitAt10, 0) / modeLogs.length) * 100).toFixed(1)),
      precisionAt5: Number((modeLogs.reduce((s, l) => s + l.precisionAt5, 0) / modeLogs.length).toFixed(3)),
      mrrAt10: Number((modeLogs.reduce((s, l) => s + l.mrrAt10, 0) / modeLogs.length).toFixed(3)),
      ndcgAt10: Number((modeLogs.reduce((s, l) => s + l.ndcgAt10, 0) / modeLogs.length).toFixed(3)),
      avgFilterMs: average(modeLogs.map((l) => l.telemetry.filterMs)),
      avgDenseMs: average(modeLogs.map((l) => l.telemetry.denseMs)),
      avgSparseMs: average(modeLogs.map((l) => l.telemetry.sparseMs)),
      avgRrfMs: average(modeLogs.map((l) => l.telemetry.rrfMs)),
      avgRerankMs: average(modeLogs.map((l) => l.telemetry.rerankMs)),
      avgTotalMs: average(totalMsList),
      p50TotalMs: percentile(totalMsList, 50),
      p95TotalMs: percentile(totalMsList, 95),
    });
  }

  // 3. Kiểm thử cô lập dữ liệu đa Tenant (Multi-Tenant Isolation Audit)
  const isolationAudit = await runTenantIsolationAudit(
    retrieval,
    tenantId,
    cases[0]?.query || 'chính sách bảo hành',
  );

  // 4. Lưu kết quả ra JSON + Markdown report
  const outDir = path.resolve(__dirname, '../benchmark-results');
  fs.mkdirSync(outDir, { recursive: true });

  const reportPayload = {
    executedAt: new Date().toISOString(),
    tenantId,
    chunkCount: tenantStats[0].cnt,
    rerankerStatus: rerankerService.getStatus(),
    isolationAudit,
    summaryByMode,
    logsByMode,
  };

  fs.writeFileSync(
    path.join(outDir, 'arch-d-benchmark.json'),
    JSON.stringify(reportPayload, null, 2),
    'utf-8',
  );

  const mdLines: string[] = [
    `# BÁO CÁO THỰC NGHIỆM ARCH-D TRÊN DỮ LIỆU THẬT VICHAT`,
    ``,
    `- **Thời gian chạy:** ${reportPayload.executedAt}`,
    `- **Tenant kiểm thử:** \`${tenantId}\` (${tenantStats[0].cnt} DocumentChunks)`,
    `- **Số câu truy vấn:** ${cases.length} truy vấn (5 nhóm nghiệp vụ)`,
    `- **Reranker (Tầng 4):** \`${reportPayload.rerankerStatus.provider}\` / \`${reportPayload.rerankerStatus.model}\``,
    `- **Kiểm thử cô lập Tenant (4 chế độ):** ${isolationAudit.passed ? '✅ PASS (0 bản ghi rò rỉ)' : `❌ FAIL (rò rỉ ${isolationAudit.leakedCount})`}`,
    ``,
    `## 1. Bảng so sánh độ chính xác truy xuất (ARCH-A / B / C / D)`,
    ``,
    `| Kiến trúc | Hit@1 | Hit@5 | Hit@10 | P@5 | MRR@10 | nDCG@10 |`,
    `|---|---:|---:|---:|---:|---:|---:|`,
    ...summaryByMode.map(
      (m) =>
        `| **${m.archMode}** | ${m.hitAt1}% | ${m.hitAt5}% | ${m.hitAt10}% | ${m.precisionAt5} | ${m.mrrAt10} | ${m.ndcgAt10} |`,
    ),
    ``,
    `## 2. Bảng độ trễ thực tế từng tầng (ms)`,
    ``,
    `| Kiến trúc | Filter (ms) | Dense (ms) | Sparse (ms) | RRF (ms) | Rerank (ms) | Avg Total (ms) | P50 (ms) | P95 (ms) |`,
    `|---|---:|---:|---:|---:|---:|---:|---:|---:|`,
    ...summaryByMode.map(
      (m) =>
        `| **${m.archMode}** | ${m.avgFilterMs} | ${m.avgDenseMs} | ${m.avgSparseMs} | ${m.avgRrfMs} | ${m.avgRerankMs} | ${m.avgTotalMs} | ${m.p50TotalMs} | ${m.p95TotalMs} |`,
    ),
    ``,
  ];

  const mdPath = path.join(outDir, 'arch-d-benchmark.md');
  fs.writeFileSync(mdPath, mdLines.join('\n'), 'utf-8');
  process.stdout.write(mdLines.join('\n') + `\nSaved report to: ${mdPath}\n`);

  await prisma.$disconnect();
}

main().catch((err) => {
  process.stderr.write(`Benchmark failed: ${err instanceof Error ? err.stack || err.message : String(err)}\n`);
  process.exit(1);
});

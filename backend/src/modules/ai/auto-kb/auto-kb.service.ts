import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../infra/prisma.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { GeminiProvider } from '../engine/providers/gemini.provider';
import { OpenAIProvider } from '../engine/providers/openai.provider';
import { ClaudeProvider } from '../engine/providers/claude.provider';
import { DeepSeekProvider } from '../engine/providers/deepseek.provider';
import { ILlmProvider } from '../engine/providers/llm-provider.interface';
import { decryptApiKey } from '../utils/ai-crypto.util';

export interface AutoKbRunResult {
  tenantId: string;
  conversationsScanned: number;
  conversationsUsed: number;
  faqsExtracted: number;
  faqsSaved: number;
  costUsd: number;
  stoppedByCostCap: boolean;
  skippedReason?: string;
}

export interface AutoKbLastRun extends Omit<AutoKbRunResult, 'tenantId'> {
  runDate: string; // YYYY-MM-DD (GMT+7)
  finishedAt: string;
  trigger: 'cron' | 'manual';
  dayCostUsd: number; // tổng chi phí auto-KB đã tiêu trong runDate
  error?: string;
}

interface ExtractedFaq {
  question: string;
  answer: string;
}

const MAX_CONVERSATIONS_PER_RUN = 40;
const MAX_TRANSCRIPT_CHARS = 6000;
const AUTO_KB_SOURCE_TYPE = 'auto_kb';
const LAST_RUN_KEY = 'autoKb:lastRun';
const LOCK_KEY = 'autoKb:lockAt';
const LOCK_TTL_MS = 30 * 60 * 1000;
const CATCH_UP_WINDOW_MIN = 180; // chạy bù tối đa 3 giờ sau giờ hẹn (vd. server vừa restart)

/**
 * Auto-KB: tự học / curate kho tri thức từ các hội thoại gần đây.
 * Dùng các cấu hình AiConfig: autoKbEnabled, cronHour, costCapPerDay,
 * minMessagesPerConv, lookbackHours.
 *
 * Tài liệu sinh ra có isActive=false (chờ chủ shop duyệt trong tab Tri thức).
 */
@Injectable()
export class AutoKbService {
  private readonly logger = new Logger(AutoKbService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly vectorStore: VectorStoreService,
    private readonly geminiProvider: GeminiProvider,
    private readonly openAiProvider: OpenAIProvider,
    private readonly claudeProvider: ClaudeProvider,
    private readonly deepseekProvider: DeepSeekProvider,
  ) {}

  private getProvider(name: string): ILlmProvider {
    switch (name) {
      case 'openai':
        return this.openAiProvider;
      case 'claude':
        return this.claudeProvider;
      case 'deepseek':
        return this.deepseekProvider;
      default:
        return this.geminiProvider;
    }
  }

  private vnNow() {
    const d = new Date(Date.now() + 7 * 3600000);
    return {
      date: d.toISOString().slice(0, 10),
      minutesOfDay: d.getUTCHours() * 60 + d.getUTCMinutes(),
    };
  }

  /** Quét mỗi 10 phút; tenant nào đến giờ hẹn (HH:mm, GMT+7) và hôm nay chưa chạy theo lịch thì chạy. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleScheduledCron() {
    const { date, minutesOfDay } = this.vnNow();

    const configs = await this.prisma.aiConfig.findMany({
      where: { autoKbEnabled: true, masterEnabled: true },
      select: { tenantId: true, cronHour: true },
    });

    for (const cfg of configs) {
      const m = /^(\d{1,2}):(\d{2})$/.exec(cfg.cronHour || '23:00');
      if (!m) continue;
      const target = Number(m[1]) * 60 + Number(m[2]);
      const elapsed = minutesOfDay - target;
      if (elapsed < 0 || elapsed >= CATCH_UP_WINDOW_MIN) continue;

      const last = await this.getLastRun(cfg.tenantId);
      if (last?.trigger === 'cron' && last.runDate === date) continue;

      try {
        const result = await this.runForTenant(cfg.tenantId, 'cron');
        this.logger.log(
          `Auto-KB tenant ${cfg.tenantId}: ${result.faqsSaved}/${result.faqsExtracted} FAQ, cost $${result.costUsd}`,
        );
      } catch (err: any) {
        this.logger.error(`Auto-KB lỗi tenant ${cfg.tenantId}: ${err?.message || err}`);
      }
    }
  }

  async getLastRun(tenantId: string): Promise<AutoKbLastRun | null> {
    const row = await this.prisma.tenantSetting.findUnique({
      where: { tenantId_key: { tenantId, key: LAST_RUN_KEY } },
    });
    if (!row) return null;
    try {
      return JSON.parse(row.value) as AutoKbLastRun;
    } catch {
      return null;
    }
  }

  private async saveLastRun(tenantId: string, run: AutoKbLastRun) {
    const value = JSON.stringify(run);
    await this.prisma.tenantSetting.upsert({
      where: { tenantId_key: { tenantId, key: LAST_RUN_KEY } },
      create: { tenantId, key: LAST_RUN_KEY, value },
      update: { value },
    });
  }

  /**
   * Khóa phân tán qua DB (an toàn khi chạy nhiều instance backend).
   * Giá trị là chuỗi ISO nên so sánh chuỗi tương đương so sánh thời gian.
   */
  private async acquireLock(tenantId: string): Promise<boolean> {
    const now = new Date();
    const nowIso = now.toISOString();
    const staleIso = new Date(now.getTime() - LOCK_TTL_MS).toISOString();
    try {
      await this.prisma.tenantSetting.create({ data: { tenantId, key: LOCK_KEY, value: nowIso } });
      return true;
    } catch {
      // Đã có bản ghi khóa: chỉ chiếm lại nếu khóa cũ đã nhả hoặc quá hạn
      const claimed = await this.prisma.tenantSetting.updateMany({
        where: { tenantId, key: LOCK_KEY, value: { lt: staleIso } },
        data: { value: nowIso },
      });
      return claimed.count === 1;
    }
  }

  private async releaseLock(tenantId: string) {
    await this.prisma.tenantSetting
      .updateMany({ where: { tenantId, key: LOCK_KEY }, data: { value: '1970-01-01T00:00:00.000Z' } })
      .catch(() => undefined);
  }

  /** Chạy auto-KB cho 1 tenant; luôn ghi lại kết quả lần chạy cuối. */
  async runForTenant(tenantId: string, trigger: 'cron' | 'manual' = 'manual'): Promise<AutoKbRunResult> {
    const result: AutoKbRunResult = {
      tenantId,
      conversationsScanned: 0,
      conversationsUsed: 0,
      faqsExtracted: 0,
      faqsSaved: 0,
      costUsd: 0,
      stoppedByCostCap: false,
    };

    if (!(await this.acquireLock(tenantId))) {
      result.skippedReason = 'Tiến trình auto-KB đang chạy.';
      return result;
    }

    const { date } = this.vnNow();
    let errorMessage: string | undefined;
    let spentBefore = 0;
    try {
      const prev = await this.getLastRun(tenantId);
      spentBefore = prev?.runDate === date ? prev.dayCostUsd || 0 : 0;
      await this.doRun(tenantId, result, spentBefore);
      return result;
    } catch (err: any) {
      errorMessage = err?.message || String(err);
      throw err;
    } finally {
      try {
        const { tenantId: _omit, ...rest } = result;
        await this.saveLastRun(tenantId, {
          ...rest,
          runDate: date,
          finishedAt: new Date().toISOString(),
          trigger,
          dayCostUsd: Number((spentBefore + result.costUsd).toFixed(6)),
          error: errorMessage,
        });
      } catch (e: any) {
        this.logger.warn(`Không lưu được lịch sử auto-KB: ${e?.message || e}`);
      }
      await this.releaseLock(tenantId);
    }
  }

  private async doRun(tenantId: string, result: AutoKbRunResult, spentBefore: number): Promise<void> {
    const config = await this.prisma.aiConfig.findUnique({ where: { tenantId } });
    if (!config || !config.encryptedApiKey) {
      result.skippedReason = 'Chưa cấu hình API key AI.';
      return;
    }

    const apiKey = decryptApiKey(config.encryptedApiKey);
    const providerName = config.provider || 'gemini';
    const provider = this.getProvider(providerName);
    let model = config.model || 'gemini-2.5-flash';
    if (providerName === 'gemini' && /^gemini-(1\.5|2\.0)/.test(model)) model = 'gemini-2.5-flash';

    const costCap = config.costCapPerDay ?? 0.5;
    const minMessages = Math.max(config.minMessagesPerConv ?? 10, 2);
    const lookbackHours = Math.max(config.lookbackHours ?? 24, 1);
    if (spentBefore >= costCap) {
      result.stoppedByCostCap = true;
      result.skippedReason = 'Đã đạt trần chi phí trong ngày.';
      return;
    }

    const since = new Date(Date.now() - lookbackHours * 3600000);

    const convs = await this.prisma.conversation.findMany({
      where: { tenantId, isDeleted: false, lastMessageAt: { gte: since } },
      orderBy: { lastMessageAt: 'desc' },
      take: MAX_CONVERSATIONS_PER_RUN * 3,
      select: { id: true },
    });
    result.conversationsScanned = convs.length;

    const existing = await this.prisma.knowledgeDocument.findMany({
      where: { tenantId, sourceType: AUTO_KB_SOURCE_TYPE },
      select: { metadata: true },
    });
    const knownQuestions = new Set<string>(
      existing.flatMap((d) => ((d.metadata as any)?.questions as string[]) || []).map((q) => this.normalize(q)),
    );

    const collected: ExtractedFaq[] = [];

    for (const conv of convs) {
      if (result.conversationsUsed >= MAX_CONVERSATIONS_PER_RUN) break;
      if (spentBefore + result.costUsd >= costCap) {
        result.stoppedByCostCap = true;
        break;
      }

      const messages = await this.prisma.message.findMany({
        where: { conversationId: conv.id, createdAt: { gte: since }, contentType: 'text', isRevoked: false },
        orderBy: { createdAt: 'asc' },
        take: 80,
        select: { direction: true, content: true },
      });
      if (messages.length < minMessages) continue;
      if (!messages.some((m) => m.direction === 'outbound') || !messages.some((m) => m.direction === 'inbound')) {
        continue;
      }

      let transcript = messages
        .filter((m) => m.content && m.content.trim())
        .map((m) => `${m.direction === 'inbound' ? 'KHÁCH' : 'SHOP'}: ${m.content!.trim()}`)
        .join('\n');
      if (transcript.length > MAX_TRANSCRIPT_CHARS) transcript = transcript.slice(-MAX_TRANSCRIPT_CHARS);

      try {
        const llm = await provider.generate({
          apiKey,
          model,
          temperature: 0.2,
          systemPrompt:
            'Bạn là biên tập viên kho tri thức cho một shop bán hàng. Từ đoạn hội thoại giữa KHÁCH và SHOP, ' +
            'rút ra các cặp hỏi-đáp TỔNG QUÁT, có thể tái sử dụng cho khách khác (chính sách, bảo hành, vận chuyển, thanh toán, thông tin sản phẩm). ' +
            'Bỏ qua thông tin cá nhân (tên, SĐT, địa chỉ, STK khách), lời chào xã giao và câu trả lời chưa chắc chắn. ' +
            'Chỉ trả về JSON hợp lệ dạng [{"question":"...","answer":"..."}], tối đa 5 mục; nếu không có gì hữu ích trả về [].',
          messages: [{ role: 'user', content: transcript }],
        });
        result.costUsd += llm.totalCostUsd || 0;
        result.conversationsUsed += 1;

        for (const faq of this.parseFaqs(llm.content)) {
          const key = this.normalize(faq.question);
          if (!key || knownQuestions.has(key)) continue;
          knownQuestions.add(key);
          collected.push(faq);
        }
      } catch (err: any) {
        this.logger.warn(`Auto-KB bỏ qua conv ${conv.id}: ${err?.message || err}`);
      }
    }

    result.faqsExtracted = collected.length;
    result.costUsd = Number(result.costUsd.toFixed(6));

    if (collected.length > 0) {
      const dateLabel = this.vnNow().date;
      const content = collected.map((f) => `Hỏi: ${f.question}\nĐáp: ${f.answer}`).join('\n\n');
      const created = await this.vectorStore.createDocumentFromText(tenantId, {
        title: `Tri thức tự học ${dateLabel}`,
        content,
        sourceType: AUTO_KB_SOURCE_TYPE,
        metadata: {
          auto: true,
          runDate: dateLabel,
          runCostUsd: result.costUsd,
          conversationsUsed: result.conversationsUsed,
          questions: collected.map((f) => f.question),
          pendingReview: true,
        },
      });
      // Chờ chủ shop duyệt: tài liệu chưa có hiệu lực cho tới khi được bật trong kho tri thức
      await this.prisma.knowledgeDocument.update({ where: { id: created.id }, data: { isActive: false } });
      result.faqsSaved = collected.length;
    }
  }

  normalize(q: string): string {
    return (q || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  }

  parseFaqs(raw: string): ExtractedFaq[] {
    if (!raw) return [];
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) return [];
    try {
      const arr = JSON.parse(match[0]);
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((x) => x && typeof x.question === 'string' && typeof x.answer === 'string')
        .map((x) => ({ question: x.question.trim(), answer: x.answer.trim() }))
        .filter((x) => x.question.length >= 5 && x.answer.length >= 5)
        .slice(0, 5);
    } catch {
      return [];
    }
  }
}

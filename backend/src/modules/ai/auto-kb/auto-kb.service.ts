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

interface ExtractedFaq {
  question: string;
  answer: string;
}

const MAX_CONVERSATIONS_PER_RUN = 40;
const MAX_TRANSCRIPT_CHARS = 6000;
const AUTO_KB_SOURCE_TYPE = 'auto_kb';

/**
 * Auto-KB: tự học / curate kho tri thức từ các hội thoại gần đây.
 * Dùng các cấu hình AiConfig: autoKbEnabled, cronHour, costCapPerDay,
 * minMessagesPerConv, lookbackHours.
 */
@Injectable()
export class AutoKbService {
  private readonly logger = new Logger(AutoKbService.name);
  private readonly running = new Set<string>();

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

  /** Chạy ở phút 0 mỗi giờ; tenant nào có cronHour trùng giờ hiện tại (GMT+7) thì chạy. */
  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyCron() {
    const vnHour = (new Date().getUTCHours() + 7) % 24;

    const configs = await this.prisma.aiConfig.findMany({
      where: { autoKbEnabled: true, masterEnabled: true },
      select: { tenantId: true, cronHour: true },
    });

    for (const cfg of configs) {
      const targetHour = parseInt((cfg.cronHour || '23:00').split(':')[0], 10);
      if (targetHour !== vnHour) continue;
      try {
        const result = await this.runForTenant(cfg.tenantId);
        this.logger.log(
          `Auto-KB tenant ${cfg.tenantId}: ${result.faqsSaved}/${result.faqsExtracted} FAQ, cost $${result.costUsd}`,
        );
      } catch (err: any) {
        this.logger.error(`Auto-KB lỗi tenant ${cfg.tenantId}: ${err?.message || err}`);
      }
    }
  }

  /** Tổng chi phí auto-KB đã tiêu hôm nay (theo GMT+7) — lưu trong metadata của tài liệu auto_kb. */
  private async getSpentToday(tenantId: string): Promise<number> {
    const vnNow = new Date(Date.now() + 7 * 3600000);
    const startOfDayVn = new Date(
      Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()) - 7 * 3600000,
    );
    const docs = await this.prisma.knowledgeDocument.findMany({
      where: { tenantId, sourceType: AUTO_KB_SOURCE_TYPE, createdAt: { gte: startOfDayVn } },
      select: { metadata: true },
    });
    return docs.reduce((sum, d) => sum + Number((d.metadata as any)?.runCostUsd || 0), 0);
  }

  async runForTenant(tenantId: string): Promise<AutoKbRunResult> {
    const result: AutoKbRunResult = {
      tenantId,
      conversationsScanned: 0,
      conversationsUsed: 0,
      faqsExtracted: 0,
      faqsSaved: 0,
      costUsd: 0,
      stoppedByCostCap: false,
    };

    if (this.running.has(tenantId)) {
      result.skippedReason = 'Tiến trình auto-KB đang chạy.';
      return result;
    }
    this.running.add(tenantId);

    try {
      const config = await this.prisma.aiConfig.findUnique({ where: { tenantId } });
      if (!config || !config.encryptedApiKey) {
        result.skippedReason = 'Chưa cấu hình API key AI.';
        return result;
      }

      const apiKey = decryptApiKey(config.encryptedApiKey);
      const providerName = config.provider || 'gemini';
      const provider = this.getProvider(providerName);
      let model = config.model || 'gemini-2.5-flash';
      if (providerName === 'gemini' && /^gemini-(1\.5|2\.0)/.test(model)) model = 'gemini-2.5-flash';

      const costCap = config.costCapPerDay ?? 0.5;
      const minMessages = Math.max(config.minMessagesPerConv ?? 10, 2);
      const lookbackHours = Math.max(config.lookbackHours ?? 24, 1);
      let spent = await this.getSpentToday(tenantId);
      if (spent >= costCap) {
        result.stoppedByCostCap = true;
        result.skippedReason = 'Đã đạt trần chi phí trong ngày.';
        return result;
      }

      const since = new Date(Date.now() - lookbackHours * 3600000);

      // Hội thoại có hoạt động trong khung lookback, có ít nhất N tin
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
        if (spent + result.costUsd >= costCap) {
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
        // Cần có cả khách hỏi lẫn shop trả lời
        if (!messages.some((m) => m.direction === 'outbound') || !messages.some((m) => m.direction === 'inbound')) continue;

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

      if (collected.length > 0) {
        const dateLabel = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
        const content = collected.map((f) => `Hỏi: ${f.question}\nĐáp: ${f.answer}`).join('\n\n');
        await this.vectorStore.createDocumentFromText(tenantId, {
          title: `Tri thức tự học ${dateLabel}`,
          content,
          sourceType: AUTO_KB_SOURCE_TYPE,
          metadata: {
            auto: true,
            runDate: dateLabel,
            runCostUsd: Number(result.costUsd.toFixed(6)),
            conversationsUsed: result.conversationsUsed,
            questions: collected.map((f) => f.question),
          },
        });
        result.faqsSaved = collected.length;
      }

      result.costUsd = Number(result.costUsd.toFixed(6));
      return result;
    } finally {
      this.running.delete(tenantId);
    }
  }

  private normalize(q: string): string {
    return (q || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  }

  private parseFaqs(raw: string): ExtractedFaq[] {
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

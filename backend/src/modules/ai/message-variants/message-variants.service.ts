import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { GeminiProvider } from '../engine/providers/gemini.provider';
import { OpenAIProvider } from '../engine/providers/openai.provider';
import { ClaudeProvider } from '../engine/providers/claude.provider';
import { DeepSeekProvider } from '../engine/providers/deepseek.provider';
import { ILlmProvider } from '../engine/providers/llm-provider.interface';
import { decryptApiKey } from '../utils/ai-crypto.util';
import { GenerateMessageVariantsDto } from './dto/generate-message-variants.dto';
import { RejectedVariant, filterVariants, parseVariantsJson } from './message-variants.util';

export interface GenerateVariantsResult {
  variants: string[];
  rejected: RejectedVariant[];
  requested: number;
  costUsd: number;
}

const MAX_ATTEMPTS = 2;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_CALLS = 10;

const CONTEXT_HINT: Record<string, string> = {
  broadcast: 'tin khuyến mại / thông báo gửi hàng loạt cho khách hàng',
  follow_up: 'tin nhắn nhắc nhẹ khách đang im lặng (follow-up chăm sóc)',
  birthday: 'lời chúc mừng sinh nhật gửi khách hàng',
};

/**
 * Sinh N biến thể "khác chữ, cùng ý" của một tin nhắn để tránh bị nền tảng gắn nhãn spam
 * do gửi hàng loạt nội dung giống hệt nhau. AI chỉ chạy lúc người dùng bấm "Tạo bằng AI";
 * biến thể được lưu cùng chiến dịch nên lúc gửi không gọi AI nữa.
 */
@Injectable()
export class MessageVariantsService {
  private readonly logger = new Logger(MessageVariantsService.name);
  private readonly callLog = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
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

  /** Chặn lạm dụng gây tốn chi phí AI: tối đa 10 lần / 10 phút / tenant. */
  private assertRateLimit(tenantId: string): void {
    const now = Date.now();
    const recent = (this.callLog.get(tenantId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX_CALLS) {
      throw new HttpException(
        'Bạn tạo biến thể quá nhiều lần, vui lòng thử lại sau vài phút.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.callLog.set(tenantId, recent);
  }

  private buildSystemPrompt(context?: string): string {
    const hint = CONTEXT_HINT[context ?? ''] ?? 'tin nhắn gửi khách hàng';
    return (
      'Bạn là chuyên gia viết nội dung chăm sóc khách hàng bằng tiếng Việt. ' +
      `Nhiệm vụ: viết lại một ${hint} thành nhiều phiên bản KHÁC CÁCH DIỄN ĐẠT nhưng GIỮ NGUYÊN Ý NGHĨA, ` +
      'để khi gửi cho nhiều người, các tin không giống hệt nhau (tránh bị nền tảng gắn nhãn spam).\n' +
      'QUY TẮC BẮT BUỘC:\n' +
      '1. Giữ nguyên 100% các biến trong ngoặc nhọn như {ten}, {phone}, {ngay}, {gio} (không dịch, không đổi tên, không thêm biến mới).\n' +
      '2. Giữ nguyên mọi đường link, mã voucher/mã giảm giá, con số, giá tiền, phần trăm, ngày giờ.\n' +
      '3. Mỗi phiên bản phải khác rõ rệt về cấu trúc câu, từ ngữ mở đầu và cách kết thúc — không chỉ đổi vài từ.\n' +
      '4. Giữ giọng điệu lịch sự, tự nhiên, phù hợp văn hoá shop Việt Nam; độ dài tương đương bản gốc; không bịa thêm ưu đãi hay cam kết mới.\n' +
      '5. Có thể thay đổi emoji nhưng đừng lạm dụng.\n' +
      'ĐỊNH DẠNG ĐẦU RA: chỉ trả về MỘT mảng JSON gồm các chuỗi, ví dụ ["phiên bản 1","phiên bản 2"]. Không giải thích, không markdown.'
    );
  }

  async generate(tenantId: string, dto: GenerateMessageVariantsDto): Promise<GenerateVariantsResult> {
    const base = dto.baseContent.trim();
    if (!base) throw new BadRequestException('Vui lòng nhập nội dung tin nhắn gốc trước.');

    const config = await this.prisma.aiConfig.findUnique({ where: { tenantId } });
    if (!config || !config.encryptedApiKey) {
      throw new BadRequestException(
        'Chưa cấu hình API key AI. Vào mục "Trợ lý AI" để thêm API key trước khi dùng tính năng này.',
      );
    }

    this.assertRateLimit(tenantId);

    const apiKey = decryptApiKey(config.encryptedApiKey);
    const providerName = config.provider || 'gemini';
    const provider = this.getProvider(providerName);
    let model = config.model || 'gemini-2.5-flash';
    if (providerName === 'gemini' && /^gemini-(1\.5|2\.0)/.test(model)) model = 'gemini-2.5-flash';

    const accepted: string[] = [];
    const rejected: RejectedVariant[] = [];
    let costUsd = 0;
    let lastError: string | undefined;

    for (let attempt = 0; attempt < MAX_ATTEMPTS && accepted.length < dto.count; attempt++) {
      const remaining = dto.count - accepted.length;
      // Xin dư ~30% vì một phần sẽ bị loại ở bước kiểm tra
      const ask = Math.min(remaining + Math.ceil(remaining * 0.3) + 1, 30);

      let userPrompt = `TIN GỐC:\n"""\n${base}\n"""\n\nHãy viết ${ask} phiên bản khác nhau.`;
      if (accepted.length > 0) {
        userPrompt +=
          '\n\nCÁC PHIÊN BẢN ĐÃ CÓ (không được trùng hoặc na ná):\n' +
          accepted.map((v, i) => `${i + 1}. ${v}`).join('\n');
      }

      try {
        const llm = await provider.generate({
          apiKey,
          model,
          temperature: 0.9,
          systemPrompt: this.buildSystemPrompt(dto.context),
          messages: [{ role: 'user', content: userPrompt }],
        });
        costUsd += llm.totalCostUsd || 0;

        const candidates = parseVariantsJson(llm.content);
        const result = filterVariants(base, candidates, accepted);
        accepted.push(...result.accepted);
        rejected.push(...result.rejected);
      } catch (err: any) {
        lastError = err?.message || String(err);
        this.logger.warn(`Sinh biến thể tin nhắn lỗi (tenant ${tenantId}, lần ${attempt + 1}): ${lastError}`);
        break;
      }
    }

    if (accepted.length === 0) {
      throw new BadGatewayException(
        lastError
          ? `Không gọi được AI: ${lastError}`
          : 'AI chưa tạo được biến thể hợp lệ nào. Hãy thử lại hoặc chỉnh lại nội dung gốc.',
      );
    }

    return {
      variants: accepted.slice(0, dto.count),
      rejected,
      requested: dto.count,
      costUsd: Number(costUsd.toFixed(6)),
    };
  }
}

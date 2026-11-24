import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { AiEngineService } from './engine/ai-engine.service';
import { UpdateAiConfigDto } from './dto/update-ai-config.dto';
import { SavePersonaDto } from './dto/save-persona.dto';
import { CreateScenarioDto } from './dto/create-scenario.dto';
import { UpdateScenarioDto } from './dto/update-scenario.dto';
import { TestApiKeyDto } from './dto/test-api-key.dto';
import { SandboxChatDto } from './dto/sandbox-chat.dto';
import { encryptApiKey, decryptApiKey, maskApiKey } from './utils/ai-crypto.util';
import { GeminiProvider } from './engine/providers/gemini.provider';
import { OpenAIProvider } from './engine/providers/openai.provider';
import { ClaudeProvider } from './engine/providers/claude.provider';
import { DeepSeekProvider } from './engine/providers/deepseek.provider';
import { VectorStoreService } from './vector-store/vector-store.service';
import { ArchMode, HybridSearchResponse } from './vector-store/hybrid-retrieval.service';
import { RerankerService, RerankerStatus } from './vector-store/reranker.service';

export interface KnowledgeUploadFile {
  originalname: string;
  mimetype?: string;
  buffer: Buffer;
  size?: number;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiEngineService: AiEngineService,
    private readonly vectorStoreService: VectorStoreService,
    private readonly geminiProvider: GeminiProvider,
    private readonly openAiProvider: OpenAIProvider,
    private readonly claudeProvider: ClaudeProvider,
    private readonly deepseekProvider: DeepSeekProvider,
    @Optional() private readonly rerankerService?: RerankerService,
  ) {}

  /**
   * Get tenant AI configuration
   */
  async getConfig(tenantId: string) {
    let config = await this.prisma.aiConfig.findUnique({
      where: { tenantId },
    });

    if (!config) {
      config = await this.prisma.aiConfig.create({
        data: {
          tenantId,
          masterEnabled: false,
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          contextMessageCount: 30,
          autoReplyLevel: 'L1',
          typingDelayMinSeconds: 2,
          typingDelayMaxSeconds: 5,
          handoverOnComplaint: true,
          productSearchEnabled: true,
          maxProductResults: 3,
          prioritizeFeatured: true,
          allowedCategories: [],
          excludedPipelineStages: ['closed', 'lost'],
          excludedTags: [],
          autoKbEnabled: false,
          cronHour: '23:00',
          costCapPerDay: 0.5,
          minMessagesPerConv: 10,
          lookbackHours: 24,
        },
      });
    }

    if (config.provider === 'gemini' && (config.model === 'gemini-2.0-flash' || config.model === 'gemini-1.5-pro' || config.model === 'gemini-1.5-flash')) {
      config.model = 'gemini-2.5-flash';
      try {
        await this.prisma.aiConfig.update({
          where: { tenantId },
          data: { model: 'gemini-2.5-flash' },
        });
      } catch {
        // Ignore in test or edge case
      }
    }

    const decryptedKey = config.encryptedApiKey ? decryptApiKey(config.encryptedApiKey) : '';

    return {
      ...config,
      apiKey: decryptedKey ? maskApiKey(decryptedKey) : '',
      hasApiKey: !!decryptedKey,
      encryptedApiKey: undefined, // Never expose raw encrypted string to frontend
    };
  }

  /**
   * Update tenant AI configuration
   */
  async updateConfig(tenantId: string, dto: UpdateAiConfigDto) {
    const existing = await this.prisma.aiConfig.findUnique({
      where: { tenantId },
    });

    let encryptedApiKey = existing?.encryptedApiKey;
    if (dto.apiKey !== undefined) {
      if (dto.apiKey.trim() === '') {
        encryptedApiKey = null;
      } else if (!dto.apiKey.includes('***')) {
        // Only update if it's a real new key (not the masked one)
        encryptedApiKey = encryptApiKey(dto.apiKey.trim());
      }
    }

    const updated = await this.prisma.aiConfig.upsert({
      where: { tenantId },
      create: {
        tenantId,
        masterEnabled: dto.masterEnabled ?? false,
        provider: dto.provider ?? 'gemini',
        encryptedApiKey,
        model: dto.model ?? 'gemini-2.5-flash',
        contextMessageCount: dto.contextMessageCount ?? 30,
        autoReplyLevel: dto.autoReplyLevel ?? 'L1',
        typingDelayMinSeconds: dto.typingDelayMinSeconds ?? 2,
        typingDelayMaxSeconds: dto.typingDelayMaxSeconds ?? 5,
        handoverOnComplaint: dto.handoverOnComplaint ?? true,
        productSearchEnabled: dto.productSearchEnabled ?? true,
        maxProductResults: dto.maxProductResults ?? 3,
        prioritizeFeatured: dto.prioritizeFeatured ?? true,
        allowedCategories: dto.allowedCategories ?? [],
        excludedPipelineStages: dto.excludedPipelineStages ?? ['closed', 'lost'],
        excludedTags: dto.excludedTags ?? [],
        autoKbEnabled: dto.autoKbEnabled ?? false,
        cronHour: dto.cronHour ?? '23:00',
        costCapPerDay: dto.costCapPerDay ?? 0.5,
        minMessagesPerConv: dto.minMessagesPerConv ?? 10,
        lookbackHours: dto.lookbackHours ?? 24,
        messageDebounceSeconds: dto.messageDebounceSeconds ?? 5,
        aiCooldownSeconds: dto.aiCooldownSeconds ?? 30,
        aiMaxPerHourPerChannel: dto.aiMaxPerHourPerChannel ?? 30,
        aiMaxPerDayPerTenant: dto.aiMaxPerDayPerTenant ?? 200,
      },
      update: {
        ...(dto.masterEnabled !== undefined && { masterEnabled: dto.masterEnabled }),
        ...(dto.provider !== undefined && { provider: dto.provider }),
        ...(encryptedApiKey !== undefined && { encryptedApiKey }),
        ...(dto.model !== undefined && { model: dto.model }),
        ...(dto.contextMessageCount !== undefined && { contextMessageCount: dto.contextMessageCount }),
        ...(dto.autoReplyLevel !== undefined && { autoReplyLevel: dto.autoReplyLevel }),
        ...(dto.typingDelayMinSeconds !== undefined && { typingDelayMinSeconds: dto.typingDelayMinSeconds }),
        ...(dto.typingDelayMaxSeconds !== undefined && { typingDelayMaxSeconds: dto.typingDelayMaxSeconds }),
        ...(dto.handoverOnComplaint !== undefined && { handoverOnComplaint: dto.handoverOnComplaint }),
        ...(dto.productSearchEnabled !== undefined && { productSearchEnabled: dto.productSearchEnabled }),
        ...(dto.maxProductResults !== undefined && { maxProductResults: dto.maxProductResults }),
        ...(dto.prioritizeFeatured !== undefined && { prioritizeFeatured: dto.prioritizeFeatured }),
        ...(dto.allowedCategories !== undefined && { allowedCategories: dto.allowedCategories }),
        ...(dto.excludedPipelineStages !== undefined && { excludedPipelineStages: dto.excludedPipelineStages }),
        ...(dto.excludedTags !== undefined && { excludedTags: dto.excludedTags }),
        ...(dto.autoKbEnabled !== undefined && { autoKbEnabled: dto.autoKbEnabled }),
        ...(dto.cronHour !== undefined && { cronHour: dto.cronHour }),
        ...(dto.costCapPerDay !== undefined && { costCapPerDay: dto.costCapPerDay }),
        ...(dto.minMessagesPerConv !== undefined && { minMessagesPerConv: dto.minMessagesPerConv }),
        ...(dto.lookbackHours !== undefined && { lookbackHours: dto.lookbackHours }),
        ...(dto.messageDebounceSeconds !== undefined && { messageDebounceSeconds: dto.messageDebounceSeconds }),
        ...(dto.aiCooldownSeconds !== undefined && { aiCooldownSeconds: dto.aiCooldownSeconds }),
        ...(dto.aiMaxPerHourPerChannel !== undefined && { aiMaxPerHourPerChannel: dto.aiMaxPerHourPerChannel }),
        ...(dto.aiMaxPerDayPerTenant !== undefined && { aiMaxPerDayPerTenant: dto.aiMaxPerDayPerTenant }),
      },
    });

    this.logger.log(`AI Config updated for tenant ${tenantId}`);
    return {
      success: true,
      message: 'Cập nhật cấu hình Trợ lý AI thành công',
      config: {
        ...updated,
        apiKey: encryptedApiKey ? maskApiKey(decryptApiKey(encryptedApiKey)) : '',
        hasApiKey: !!encryptedApiKey,
        encryptedApiKey: undefined,
      },
    };
  }

  /**
   * Test API Key connection
   */
  async testApiKey(tenantId: string, dto: TestApiKeyDto) {
    let keyToTest = dto.apiKey?.trim();

    if (!keyToTest || keyToTest.includes('***')) {
      const config = await this.prisma.aiConfig.findUnique({ where: { tenantId } });
      if (config?.encryptedApiKey) {
        keyToTest = decryptApiKey(config.encryptedApiKey);
      }
    }

    if (!keyToTest) {
      throw new BadRequestException('Vui lòng nhập API Key để kiểm tra kết nối.');
    }

    let result;
    if (dto.provider === 'openai') {
      result = await this.openAiProvider.testApiKey(keyToTest, dto.model || 'gpt-4o-mini');
    } else if (dto.provider === 'claude') {
      result = await this.claudeProvider.testApiKey(keyToTest, dto.model || 'claude-3-5-haiku-20241022');
    } else if (dto.provider === 'deepseek') {
      result = await this.deepseekProvider.testApiKey(keyToTest, dto.model || 'deepseek-chat');
    } else {
      result = await this.geminiProvider.testApiKey(keyToTest, dto.model || 'gemini-2.5-flash');
    }

    return result;
  }

  /**
   * Get all personas of tenant (seeds defaults if empty)
   */
  async getPersonas(tenantId: string) {
    let personas = await this.prisma.aiPersona.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
    });

    if (personas.length === 0) {
      // Seed default Shared and Base personas
      const shared = await this.prisma.aiPersona.create({
        data: {
          tenantId,
          scope: 'shared',
          name: 'Chung & Hạn chế (_shared.md)',
          rolePrompt: 'Nhân viên tư vấn chính thức của cửa hàng',
          tonePrompt: 'Xưng em, gọi anh/chị. Giọng điệu thân thiện, nhiệt tình, lịch sự. Mỗi câu trả lời từ 1-3 câu.',
          policyPrompt: 'Bảo hành chính hãng 24 tháng tận nhà. Lỗi 1 đổi 1 trong 30 ngày. Miễn phí vận chuyển và lắp đặt nội thành.',
          rawMarkdown: '# Quy tắc chung\n- Xưng em, gọi anh/chị\n- Cam kết bảo hành 24 tháng\n- Giao hàng hỏa tốc trong 2h',
        },
      });

      const base = await this.prisma.aiPersona.create({
        data: {
          tenantId,
          scope: 'base',
          name: 'Mẫu gốc tư vấn (base.md)',
          rolePrompt: 'Tư vấn viên bán khóa cửa điện tử / thông minh cao cấp chính hãng',
          tonePrompt: 'Tập trung hỏi loại cửa (gỗ, nhôm xingfa, sắt) và công năng mong muốn (vân tay, mật mã, thẻ từ, mở qua app).',
          policyPrompt: 'Hỗ trợ khảo sát cửa tận nơi trước khi lắp đặt hoàn toàn miễn phí.',
          rawMarkdown: '# Persona Mẫu Gốc\n- Tư vấn khóa cửa thông minh\n- Khảo sát cửa miễn phí',
        },
      });

      personas = [shared, base];
    }

    return personas;
  }

  /**
   * Save or update persona
   */
  async savePersona(tenantId: string, userId: string, dto: SavePersonaDto) {
    const existing = await this.prisma.aiPersona.findFirst({
      where: {
        tenantId,
        scope: dto.scope,
        channelId: dto.channelId || null,
      },
    });

    if (existing) {
      const updated = await this.prisma.aiPersona.update({
        where: { id: existing.id },
        data: {
          name: dto.name,
          rolePrompt: dto.rolePrompt ?? existing.rolePrompt ?? '',
          tonePrompt: dto.tonePrompt ?? existing.tonePrompt ?? '',
          policyPrompt: dto.policyPrompt ?? existing.policyPrompt ?? '',
          rawMarkdown: dto.rawMarkdown !== undefined ? dto.rawMarkdown : existing.rawMarkdown,
          isActive: dto.isActive ?? true,
          version: existing.version + 1,
        },
      });
      return updated;
    }

    const created = await this.prisma.aiPersona.create({
      data: {
        tenantId,
        scope: dto.scope,
        channelId: dto.channelId || null,
        name: dto.name,
        rolePrompt: dto.rolePrompt ?? '',
        tonePrompt: dto.tonePrompt ?? '',
        policyPrompt: dto.policyPrompt ?? '',
        rawMarkdown: dto.rawMarkdown ?? '',
        isActive: dto.isActive ?? true,
        createdBy: userId,
      },
    });
    return created;
  }

  /**
   * Get all scenarios
   */
  async getScenarios(tenantId: string) {
    return this.prisma.aiScenario.findMany({
      where: { tenantId },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Create scenario
   */
  async createScenario(tenantId: string, userId: string, dto: CreateScenarioDto) {
    return this.prisma.aiScenario.create({
      data: {
        tenantId,
        name: dto.name,
        matchType: dto.matchType || 'keyword',
        keywords: dto.keywords || [],
        answer: dto.answer,
        channelId: dto.channelId || null,
        priority: dto.priority ?? 0,
        isActive: dto.isActive ?? true,
        createdBy: userId,
      },
    });
  }

  /**
   * Update scenario
   */
  async updateScenario(tenantId: string, id: string, dto: UpdateScenarioDto) {
    const scenario = await this.prisma.aiScenario.findFirst({
      where: { id, tenantId },
    });
    if (!scenario) throw new NotFoundException('Không tìm thấy kịch bản AI');

    return this.prisma.aiScenario.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.matchType !== undefined && { matchType: dto.matchType }),
        ...(dto.keywords !== undefined && { keywords: dto.keywords }),
        ...(dto.answer !== undefined && { answer: dto.answer }),
        ...(dto.channelId !== undefined && { channelId: dto.channelId }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  /**
   * Delete scenario
   */
  async deleteScenario(tenantId: string, id: string) {
    const scenario = await this.prisma.aiScenario.findFirst({
      where: { id, tenantId },
    });
    if (!scenario) throw new NotFoundException('Không tìm thấy kịch bản AI');

    await this.prisma.aiScenario.delete({ where: { id } });
    return { success: true, message: 'Đã xóa kịch bản AI' };
  }

  /**
   * Sandbox chat simulation with live LLM, Tool Calling & ARCH-D Hybrid Retrieval
   */
  async sandboxChat(tenantId: string, dto: SandboxChatDto) {
    return this.aiEngineService.generateReply({
      tenantId,
      conversationId: '',
      incomingMessage: dto.message,
      channelId: dto.channelId,
      overrideProvider: dto.overrideProvider,
      overrideModel: dto.overrideModel,
      archMode: dto.archMode,
      customHistory: dto.history || [],
    });
  }

  /**
   * Get audit logs
   */
  async getAuditLogs(tenantId: string, limit: number = 50) {
    return this.prisma.aiAuditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
    });
  }

  /**
   * Đồng bộ toàn bộ sản phẩm vào pgvector store
   */
  async syncVectorProducts(tenantId: string) {
    return this.vectorStoreService.syncAllProducts(tenantId);
  }

  /**
   * Lấy thông tin thống kê của Vector Store
   */
  async getVectorStats(tenantId: string) {
    return this.vectorStoreService.getStats(tenantId);
  }

  /**
   * Thử nghiệm tìm kiếm (tương thích ngược trả về mảng kết quả, nâng cấp dùng ARCH-D)
   */
  async testVectorSearch(
    tenantId: string,
    query: string,
    topK?: number,
    archMode?: ArchMode,
    sourceType?: string,
  ) {
    if (typeof this.vectorStoreService.hybridSearch === 'function') {
      const res = await this.vectorStoreService.hybridSearch(tenantId, query, {
        topK: topK || 5,
        archMode,
        sourceType,
        bypassChitchatGuard: true,
      });
      return res.results;
    }
    return this.vectorStoreService.semanticSearch(tenantId, query, topK || 5, sourceType);
  }

  /**
   * Thử nghiệm truy xuất lai 4 tầng ARCH-D kèm Telemetry chi tiết từng tầng (cho Debug & Benchmark)
   */
  async testHybridSearch(
    tenantId: string,
    query: string,
    topK?: number,
    archMode?: ArchMode,
    sourceType?: string,
  ): Promise<HybridSearchResponse> {
    return this.vectorStoreService.hybridSearch(tenantId, query, {
      topK: topK || 5,
      archMode,
      sourceType,
      bypassChitchatGuard: true,
    });
  }

  /**
   * Trạng thái cấu hình Cross-Encoder Reranker (Tầng 4 ARCH-D)
   */
  getRerankerStatus(): RerankerStatus {
    if (this.rerankerService) {
      return this.rerankerService.getStatus();
    }
    return { provider: 'none', model: 'none', configured: false, timeoutMs: 1500 };
  }

  /**
   * Tạo tài liệu tri thức từ văn bản nhập tay
   */
  async createKnowledgeText(
    tenantId: string,
    dto: { title: string; content: string; sourceType?: string; metadata?: Record<string, unknown> },
  ) {
    return this.vectorStoreService.createDocumentFromText(tenantId, dto);
  }

  /**
   * Tạo tài liệu tri thức từ file upload (PDF, DOCX, TXT, MD, CSV)
   */
  async createKnowledgeFile(
    tenantId: string,
    file: KnowledgeUploadFile,
    title?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file để tải lên.');
    }
    return this.vectorStoreService.createDocumentFromFile(
      tenantId,
      file.buffer,
      file.originalname,
      file.mimetype,
      title,
    );
  }

  /**
   * Danh sách tài liệu tri thức của tenant
   */
  async listKnowledgeDocuments(tenantId: string, sourceType?: string) {
    return this.vectorStoreService.listDocuments(tenantId, sourceType);
  }

  /**
   * Xem chi tiết tài liệu và danh sách chunks
   */
  async getKnowledgeDocument(tenantId: string, id: string) {
    return this.vectorStoreService.getDocumentDetails(tenantId, id);
  }

  /**
   * Bật/tắt trạng thái hiệu lực của tài liệu
   */
  async toggleKnowledgeActive(tenantId: string, id: string, isActive: boolean) {
    return this.vectorStoreService.toggleDocumentActive(tenantId, id, isActive);
  }

  /**
   * Xóa tài liệu khỏi kho tri thức
   */
  async deleteKnowledgeDocument(tenantId: string, id: string) {
    return this.vectorStoreService.deleteDocument(tenantId, id);
  }

  /**
   * Reindex lại tài liệu
   */
  async reindexKnowledgeDocument(tenantId: string, id: string) {
    return this.vectorStoreService.reindexDocument(tenantId, id);
  }
}

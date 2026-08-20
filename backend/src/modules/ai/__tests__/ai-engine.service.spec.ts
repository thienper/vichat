import { Test, TestingModule } from '@nestjs/testing';
import { AiEngineService } from '../engine/ai-engine.service';
import { ProductSearchTool } from '../engine/tools/product-search.tool';
import { GeminiProvider } from '../engine/providers/gemini.provider';
import { OpenAIProvider } from '../engine/providers/openai.provider';
import { ClaudeProvider } from '../engine/providers/claude.provider';
import { DeepSeekProvider } from '../engine/providers/deepseek.provider';
import { EmbeddingService } from '../engine/providers/embedding.service';
import { PrismaService } from '../../../infra/prisma.service';
import { encryptApiKey } from '../utils/ai-crypto.util';

describe('AiEngineService', () => {
  let engineService: AiEngineService;
  let productSearchTool: ProductSearchTool;

  const mockPrismaService = {
    aiConfig: {
      findUnique: jest.fn(),
    },
    aiPersona: {
      findMany: jest.fn(),
    },
    aiScenario: {
      findMany: jest.fn(),
    },
    customer: {
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
  };

  const mockGeminiProvider = {
    generate: jest.fn(),
    testApiKey: jest.fn(),
  };

  const mockOpenAiProvider = {
    generate: jest.fn(),
    testApiKey: jest.fn(),
  };

  const mockClaudeProvider = {
    generate: jest.fn(),
    testApiKey: jest.fn(),
  };

  const mockDeepSeekProvider = {
    generate: jest.fn(),
    testApiKey: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiEngineService,
        ProductSearchTool,
        { provide: PrismaService, useValue: mockPrismaService },
        {
          provide: EmbeddingService,
          useValue: {
            generateEmbedding: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
            cosineSimilarity: jest.fn().mockReturnValue(0.92),
            buildProductTextRepresentation: jest.fn().mockReturnValue('Product text representation'),
          },
        },
        { provide: GeminiProvider, useValue: mockGeminiProvider },
        { provide: OpenAIProvider, useValue: mockOpenAiProvider },
        { provide: ClaudeProvider, useValue: mockClaudeProvider },
        { provide: DeepSeekProvider, useValue: mockDeepSeekProvider },
      ],
    }).compile();

    engineService = module.get<AiEngineService>(AiEngineService);
    productSearchTool = module.get<ProductSearchTool>(ProductSearchTool);
  });

  it('should trigger handover if customer message contains complaint/handover phrase', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      handoverOnComplaint: true,
    });

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Tôi muốn gặp người thật để nói chuyện!',
    });

    expect(result.isHandoverTriggered).toBe(true);
    expect(result.reply).toContain('kết nối ngay với quản lý chuyên viên');
  });

  it('should inject active scenarios into system prompt and process with LLM', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      encryptedApiKey: encryptApiKey('AIzaSyTestKey'),
      handoverOnComplaint: true,
    });

    mockPrismaService.aiScenario.findMany.mockResolvedValue([
      {
        id: 'sc-1',
        name: 'STK Chuyển khoản',
        keywords: ['stk', 'số tài khoản', 'chuyển khoản'],
        answer: 'Dạ STK bên em là MB Bank: 9999999999 - CTY VICHAT ạ.',
        priority: 10,
        isActive: true,
      },
    ]);
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);

    mockGeminiProvider.generate.mockResolvedValue({
      content: 'Dạ anh/chị chọn giúp em mẫu sản phẩm mình ưng ý và gửi em Tên + SĐT + Địa chỉ nhận hàng trước nha!',
      promptTokens: 50,
      completionTokens: 25,
      totalCostUsd: 0.0001,
    });

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Cho mình xin stk chuyển khoản đặt cọc nhé',
    });

    expect(result.reply).toContain('Địa chỉ nhận hàng');
    expect(result.promptDebug).toContain('STK Chuyển khoản');
    expect(result.promptDebug).toContain('MB Bank: 9999999999');
  });

  it('should handle tool call search_products and generate response with product cards', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.0-flash',
      encryptedApiKey: encryptApiKey('AIzaSyTestKey'),
      productSearchEnabled: true,
    });

    mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);

    // 1st LLM call: LLM outputs tool_call
    mockGeminiProvider.generate
      .mockResolvedValueOnce({
        content: '',
        toolCalls: [
          {
            name: 'search_products',
            args: { keyword: 'Kasa K30', minPrice: 2000000, maxPrice: 3500000 },
          },
        ],
        promptTokens: 100,
        completionTokens: 20,
        totalCostUsd: 0.0001,
        latencyMs: 150,
      })
      // 2nd LLM call: LLM synthesizes natural response
      .mockResolvedValueOnce({
        content: 'Dạ bên em có mẫu Khóa điện tử Kasa K30 giá 2.800.000đ rất hợp với nhu cầu của anh/chị ạ!',
        promptTokens: 150,
        completionTokens: 50,
        totalCostUsd: 0.0002,
        latencyMs: 180,
      });

    mockPrismaService.product.findMany.mockResolvedValue([
      {
        id: 'prod-1',
        code: '040165',
        name: 'Khóa Kasa K30',
        price: 2800000,
        originalPrice: 3200000,
        imageUrls: ['https://img.vietieplock.vn/kasa.jpg'],
        isFeatured: true,
        isSelling: true,
        categoryGroup: 'Khóa nhôm',
        unlockFeatures: ['Vân tay', 'App'],
        customAttributes: [],
      },
    ]);

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Shop có mẫu Kasa K30 không, giá tầm 2-3 triệu?',
    });

    expect(result.reply).toContain('Kasa K30');
    expect(result.productCards).toHaveLength(1);
    expect(result.productCards[0].code).toBe('040165');
    expect(result.toolCallsExecuted).toHaveLength(1);
    expect(result.toolCallsExecuted[0].name).toBe('search_products');
  });
});

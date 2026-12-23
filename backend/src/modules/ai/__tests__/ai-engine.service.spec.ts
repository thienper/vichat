import { Test, TestingModule } from '@nestjs/testing';
import { AiEngineService } from '../engine/ai-engine.service';
import { resolveFinalProductCards } from '../engine/product-card-selector.util';
import { ProductSearchTool } from '../engine/tools/product-search.tool';
import { OrderCreationTool } from '../engine/tools/order-creation.tool';
import { OrderStatusTool } from '../engine/tools/order-status.tool';
import { GeminiProvider } from '../engine/providers/gemini.provider';
import { OpenAIProvider } from '../engine/providers/openai.provider';
import { ClaudeProvider } from '../engine/providers/claude.provider';
import { DeepSeekProvider } from '../engine/providers/deepseek.provider';
import { VectorStoreService } from '../vector-store/vector-store.service';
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

  const mockOrderCreationTool = {
    getToolDeclaration: jest.fn().mockReturnValue({ name: 'create_order' }),
    execute: jest.fn().mockResolvedValue({ success: true }),
  };

  const mockOrderStatusTool = {
    getToolDeclaration: jest.fn().mockReturnValue({ name: 'check_order_status' }),
    execute: jest.fn().mockResolvedValue({
      success: true,
      found: true,
      orders: [],
      summaryForLLM: '1. Mã đơn: DH-716647 | Trạng thái: Đang giao hàng (SHIPPING)',
    }),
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

  const mockVectorStoreService = {
    upsertProductEmbedding: jest.fn().mockResolvedValue(undefined),
    deleteDocumentBySource: jest.fn().mockResolvedValue(undefined),
    syncAllProducts: jest.fn().mockResolvedValue({ total: 1, success: 1, failed: 0 }),
    searchProducts: jest.fn().mockResolvedValue({ summaryForLLM: '', products: [], totalFound: 0 }),
    semanticSearch: jest.fn().mockResolvedValue([]),
    getStats: jest.fn().mockResolvedValue({ totalDocuments: 0, totalChunks: 0, embeddedProductsCount: 0, totalProductsCount: 0 }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiEngineService,
        ProductSearchTool,
        { provide: OrderCreationTool, useValue: mockOrderCreationTool },
        { provide: OrderStatusTool, useValue: mockOrderStatusTool },
        { provide: PrismaService, useValue: mockPrismaService },
        {
          provide: VectorStoreService,
          useValue: mockVectorStoreService,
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

    // Kiểm tra fallback xác nhận đơn khi LLM lỗi sau khi create_order đã tạo đơn
    jest.clearAllMocks();
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      encryptedApiKey: encryptApiKey('AIzaSyTestKey'),
      productSearchEnabled: false,
    });
    mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);

    mockOrderCreationTool.execute.mockResolvedValueOnce({
      success: true,
      orderCode: 'DH-123456',
      productName: 'Gamer G9',
      order: { id: 'o-1' },
    });
    mockGeminiProvider.generate
      .mockResolvedValueOnce({
        content: '',
        toolCalls: [{ name: 'create_order', args: { customerName: 'Thiện', customerPhone: '0987', productName: 'Gamer G9', price: 1 } }],
        promptTokens: 10,
        completionTokens: 5,
        totalCostUsd: 0,
        latencyMs: 1,
      })
      .mockRejectedValueOnce(new Error('Gemini API error 429'));

    const fallbackResult = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Thiện 09876166552 Hồ Chí Minh',
    });

    expect(fallbackResult.orderCreated).toEqual({ id: 'o-1' });
    expect(fallbackResult.reply).toContain('DH-123456');
    expect(fallbackResult.reply).toContain('Gamer G9');
  });

  it('should handle tool call search_products and generate response with product cards', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.0-flash',
      encryptedApiKey: encryptApiKey('AIzaSyTestKey'),
      productSearchEnabled: true,
      maxProductResults: 3,
    });

    mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);

    // Products in DB for proactive search to find
    mockVectorStoreService.searchProducts.mockResolvedValueOnce({
      summaryForLLM: 'Tìm thấy 1 sản phẩm phù hợp trong kho:\n• [Mã: 040165] Khóa Kasa K30 - Giá: 2.800.000 VNĐ',
      products: [
        {
          id: 'prod-1',
          code: '040165',
          name: 'Khóa Kasa K30',
          price: 2800000,
          originalPrice: 3200000,
          imageUrls: ['https://img.vietieplock.vn/kasa.jpg'],
          imageUrl: 'https://img.vietieplock.vn/kasa.jpg',
          isFeatured: true,
          categoryGroup: 'Khóa nhôm',
          unlockFeatures: ['Vân tay', 'App'],
          customAttributes: [],
        },
      ],
      totalFound: 1,
    });

    // With proactive search, LLM is called only once (no tool calling needed)
    mockGeminiProvider.generate.mockResolvedValueOnce({
      content: 'Dạ bên em có mẫu Kasa K30 rất phù hợp nhu cầu anh/chị, em gửi kèm bên dưới nha! 😊',
      promptTokens: 100,
      completionTokens: 30,
      totalCostUsd: 0.0001,
      latencyMs: 150,
    });

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Shop có mẫu Kasa K30 không, giá tầm 2-3 triệu?',
    });

    // Proactive search should find products and record tool execution
    expect(result.productCards).toHaveLength(1);
    expect(result.productCards[0].code).toBe('040165');
    expect(result.toolCallsExecuted).toHaveLength(1);
    expect(result.toolCallsExecuted[0].name).toBe('search_products');
    // LLM reply should be the natural text from the single LLM call
    expect(result.reply).toBeTruthy();
  });

  it('should match unaccented Vietnamese scenarios and set real matchedScenarioId', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      encryptedApiKey: encryptApiKey('AIzaSyTestKey'),
    });
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);
    mockPrismaService.aiScenario.findMany.mockResolvedValue([
      {
        id: 'sc-warranty',
        name: 'Chính sách bảo hành',
        keywords: ['bảo hành', 'đổi trả'],
        answer: 'Bảo hành chính hãng 24 tháng.',
        priority: 10,
        isActive: true,
      },
      {
        id: 'sc-irrelevant',
        name: 'Tuyển dụng',
        keywords: ['tuyển dụng'],
        answer: 'Gửi CV về hr@shop.vn',
        priority: 5,
        isActive: true,
      },
    ]);
    mockGeminiProvider.generate.mockResolvedValue({
      content: 'Dạ bên em bảo hành chính hãng 24 tháng anh nhé.',
      promptTokens: 60,
      completionTokens: 20,
      totalCostUsd: 0.0001,
      latencyMs: 110,
    });

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'chinh sach bao hanh ben minh sao vay?',
    });

    expect(result.matchedScenarioId).toBe('sc-warranty');
    expect(result.promptDebug).toContain('[KHỚP CHÍNH XÁC — ƯU TIÊN]');
    expect(result.promptDebug).not.toContain('Tuyển dụng');
    expect(mockGeminiProvider.generate).toHaveBeenCalledWith(
      expect.objectContaining({ temperature: 0.15 }),
    );
  });

  it('should rewrite contextual follow-up queries using previous product card index', () => {
    const cards = new Map<number, string>([[2, 'TP-PH-004 — Tai nghe Pro — 890,000đ']]);
    const rewritten = engineService.rewriteQueryWithHistory(
      'cái thứ 2 bảo hành sao em?',
      [{ role: 'assistant', content: '[Thẻ SP #2: TP-PH-004 — Tai nghe Pro — 890,000đ]' }],
      cards,
    );

    expect(rewritten).toContain('TP-PH-004');
    expect(rewritten).toContain('Tai nghe Pro');
  });

  it('should NOT pollute a brand-new product availability question ("Có dây sạc kh shop") with previous card', () => {
    const cards = new Map<number, string>([[2, 'TP-PB-002 — PowerBank P20 20000 65W — 1.290.000đ']]);
    const rewritten = engineService.rewriteQueryWithHistory(
      'Có dây sạc kh shop',
      [{ role: 'assistant', content: '[Thẻ SP #2: TP-PB-002 — PowerBank P20 20000 65W — 1.290.000đ]' }],
      cards,
    );

    expect(rewritten).toBe('Có dây sạc kh shop');
    expect(rewritten).not.toContain('TP-PB-002');
  });

  it('should trigger proactive search on "Có dây sạc kh shop" and handle [NEED_HANDOVER] cleanly', async () => {
    mockPrismaService.aiConfig.findUnique.mockResolvedValue({
      tenantId: 'tenant-1',
      masterEnabled: true,
      provider: 'deepseek',
      model: 'deepseek-chat',
      encryptedApiKey: encryptApiKey('sk-test-key'),
      productSearchEnabled: true,
      maxProductResults: 5,
    });
    mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
    mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
    mockPrismaService.message.findMany.mockResolvedValue([]);

    mockVectorStoreService.searchProducts.mockResolvedValueOnce({
      summaryForLLM: 'Không tìm thấy sản phẩm nào trong kho khớp với tiêu chí tìm kiếm.',
      products: [],
      totalFound: 0,
    });

    mockDeepSeekProvider.generate.mockResolvedValueOnce({
      content: 'Dạ phần chiết khấu sỉ riêng này em chuyển ngay cho nhân viên phụ trách hỗ trợ anh trực tiếp ạ.\n[NEED_HANDOVER]',
      promptTokens: 60,
      completionTokens: 25,
      totalCostUsd: 0.0001,
      latencyMs: 110,
    });

    const result = await engineService.generateReply({
      tenantId: 'tenant-1',
      conversationId: 'conv-1',
      incomingMessage: 'Có dây sạc kh shop',
    });

    expect(mockVectorStoreService.searchProducts).toHaveBeenCalledWith(
      'tenant-1',
      expect.objectContaining({ keyword: 'dây sạc' }),
    );
    expect(result.isHandoverTriggered).toBe(true);
    expect(result.reply).not.toContain('NEED_HANDOVER');
  });

  describe('3-Layer Product Card Selection (preventing wrong product cards)', () => {
    const powerBankCandidates = [
      {
        id: 'prod-p10',
        code: 'TP-PB-001',
        name: 'PowerBank P10 10000',
        description: 'Pin dự phòng nhỏ gọn kèm màn hình % pin',
        price: 690000,
        originalPrice: 790000,
        imageUrls: ['https://img.test/p10.jpg'],
        imageUrl: 'https://img.test/p10.jpg',
        isFeatured: true,
        categoryGroup: 'Pin dự phòng',
        unlockFeatures: ['USB-C hai chiều'],
        customAttributes: [
          { name: 'Dung lượng', value: '10000mAh' },
          { name: 'Công suất', value: '22.5W' },
        ],
      },
      {
        id: 'prod-p20',
        code: 'TP-PB-002',
        name: 'PowerBank P20 20000 65W',
        description: 'Pin dự phòng sạc laptop công suất lớn',
        price: 1290000,
        originalPrice: 1490000,
        imageUrls: ['https://img.test/p20.jpg'],
        imageUrl: 'https://img.test/p20.jpg',
        isFeatured: false,
        categoryGroup: 'Pin dự phòng',
        unlockFeatures: ['PD/PPS'],
        customAttributes: [
          { name: 'Dung lượng', value: '20000mAh' },
          { name: 'Công suất', value: '65W' },
        ],
      },
    ];

    it('Layer 1: should select only codes listed in [SEND_CARDS: ...] and strip tag from final reply', async () => {
      mockPrismaService.aiConfig.findUnique.mockResolvedValue({
        tenantId: 'tenant-1',
        masterEnabled: true,
        provider: 'deepseek',
        model: 'deepseek-chat',
        encryptedApiKey: encryptApiKey('sk-test-key'),
        productSearchEnabled: true,
        maxProductResults: 5,
      });
      mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
      mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
      mockPrismaService.message.findMany.mockResolvedValue([]);

      mockVectorStoreService.searchProducts.mockResolvedValueOnce({
        summaryForLLM: '1. [Mã: TP-PB-001] PowerBank P10 10000\n2. [Mã: TP-PB-002] PowerBank P20 20000 65W',
        products: powerBankCandidates,
        totalFound: 2,
      });

      // 1st call triggers tool search_products; 2nd call picks only TP-PB-001 via [SEND_CARDS]
      mockDeepSeekProvider.generate
        .mockResolvedValueOnce({
          content: '',
          toolCalls: [
            {
              id: 'call_1',
              name: 'search_products',
              args: { keyword: 'pin dự phòng', categoryGroup: 'Pin dự phòng', limit: 5 },
            },
          ],
          promptTokens: 80,
          completionTokens: 20,
          totalCostUsd: 0.0001,
          latencyMs: 120,
        })
        .mockResolvedValueOnce({
          content:
            'Dạ mẫu 10.000mAh nhỏ gọn bên em có PowerBank P10, kèm màn hình % pin với USB-C hai chiều. Em gửi anh xem thử nha.\n[SEND_CARDS: TP-PB-001]',
          promptTokens: 120,
          completionTokens: 40,
          totalCostUsd: 0.0001,
          latencyMs: 150,
        });

      const result = await engineService.generateReply({
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        incomingMessage: 'Loại nhỏ thoi, 10k mah',
      });

      expect(result.productCards).toHaveLength(1);
      expect(result.productCards[0].code).toBe('TP-PB-001');
      expect(result.reply).not.toContain('SEND_CARDS');
      expect(result.reply).toContain('PowerBank P10');
    });

    it('Layer 1: should send 0 product cards when LLM responds with [SEND_CARDS: NONE]', () => {
      const selected = engineService.selectFinalProductCards(
        powerBankCandidates,
        'Dạ bên em hiện chưa có mẫu sạc 30.000mAh ạ.\n[SEND_CARDS: NONE]',
        'có loại 30k mah không',
      );
      expect(selected).toEqual([]);
    });

    it('Layer 2 (Screenshot regression): should keep ONLY TP-PB-001 when LLM omits [SEND_CARDS] and only names PowerBank P10', () => {
      const selected = engineService.selectFinalProductCards(
        powerBankCandidates,
        'Dạ mẫu 10.000mAh nhỏ gọn bên em có PowerBank P10, kèm màn hình % pin với USB-C hai chiều. Em gửi anh xem thử nha.',
        'Loại nhỏ thoi',
      );
      expect(selected.map((p) => p.code)).toEqual(['TP-PB-001']);
    });

    it('Layer 3: should prune conflicting 20000mAh card even on generic reply with no [SEND_CARDS] and no model name', () => {
      const selected = engineService.selectFinalProductCards(
        powerBankCandidates,
        'Dạ em gửi anh xem thử mẫu phù hợp nha.',
        'Loại nhỏ thoi, 10k mah',
      );
      expect(selected.map((p) => p.code)).toEqual(['TP-PB-001']);
    });

    it('should keep all non-conflicting candidates on generic browsing reply', () => {
      const selected = engineService.selectFinalProductCards(
        powerBankCandidates,
        'Dạ em gửi anh xem thử mấy mẫu pin dự phòng bán chạy nha.',
        'cho xem mấy mẫu pin dự phòng',
      );
      expect(selected.map((p) => p.code)).toEqual(['TP-PB-001', 'TP-PB-002']);
    });

    it('should return empty cards when LLM states unavailable without offering alternatives', () => {
      const selected = engineService.selectFinalProductCards(
        powerBankCandidates,
        'Dạ hiện tại bên em chưa có mẫu nào phù hợp yêu cầu này ạ.',
        'bên bạn có máy chiếu không',
      );
      expect(selected).toEqual([]);

      const outOfCatalogRefusal = resolveFinalProductCards({
        candidates: [
          {
            id: 'prod-plug',
            code: 'TP-SH-003',
            name: 'Smart Plug P1',
            price: 299000,
            originalPrice: 350000,
            imageUrls: [],
            isFeatured: false,
            categoryGroup: 'Smart Home',
            unlockFeatures: [],
            customAttributes: [],
          },
        ],
        rawReply:
          'Dạ shop em chưa kinh doanh tủ lạnh anh ơi, hiện chỉ có điện thoại, màn hình, phụ kiện với đồ smart home thôi ạ.',
        userQuery: 'Có bán tủ lạnh kh shop',
        maxCards: 1,
      });
      expect(outOfCatalogRefusal.selectedCards).toEqual([]);
      expect(outOfCatalogRefusal.missingCodesToHydrate).toEqual([]);
    });

    it('10:54 PM Screenshot regression: should DROP single wrong candidate Buds Air 2 and hydrate GaN Charger 65W from Layer 4 RAG', () => {
      const wrongSingleCandidate = [
        {
          id: 'prod-buds',
          code: 'TP-AU-001',
          name: 'Buds Air 2',
          price: 1290000,
          originalPrice: 1490000,
          imageUrls: ['https://img.test/buds.jpg'],
          isFeatured: false,
          categoryGroup: 'Âm thanh',
          unlockFeatures: ['ANC'],
          customAttributes: [{ name: 'Pin', value: '28 giờ kèm hộp sạc' }],
        },
      ];
      const ragHints = [
        { sourceId: 'prod-buds', code: 'TP-AU-001', name: 'Buds Air 2' },
        { sourceId: 'prod-gan65', code: 'TP-CH-001', name: 'GaN Charger 65W' },
      ];

      const outcome = resolveFinalProductCards({
        candidates: wrongSingleCandidate,
        ragProductHints: ragHints,
        rawReply:
          'Dạ có nha anh, bên em có GaN Charger 65W sạc được laptop, tablet với điện thoại luôn. Anh cần sạc cho máy gì ạ?',
        userQuery: 'Có sạc kh',
        maxCards: 1,
      });

      expect(outcome.selectedCards).toEqual([]);
      expect(outcome.missingCodesToHydrate).toEqual(['TP-CH-001']);
    });

    it('should NOT send premature card when LLM asks a pure clarifying question without naming a product', () => {
      const outcome = resolveFinalProductCards({
        candidates: powerBankCandidates,
        rawReply: 'Dạ anh cần dung lượng tầm bao nhiêu, có cần sạc được laptop không ạ?',
        userQuery: 'Cần mua sạc dự phòng',
        maxCards: 1,
      });

      expect(outcome.selectedCards).toEqual([]);
      expect(outcome.missingCodesToHydrate).toEqual([]);
    });

    it('should NEVER fall back to wrong candidate when LLM explicitly requests another code via [SEND_CARDS]', () => {
      const outcome = resolveFinalProductCards({
        candidates: [powerBankCandidates[1]], // TP-PB-002 only
        rawReply: 'Dạ em gửi anh mẫu củ sạc 65W nha.\n[SEND_CARDS: TP-CH-001]',
        userQuery: 'Có sạc 65w kh',
        maxCards: 1,
      });

      expect(outcome.selectedCards).toEqual([]);
      expect(outcome.missingCodesToHydrate).toEqual(['TP-CH-001']);
    });

    it('should call check_order_status tool when customer asks "Đơn hàng tôi tới đâu r" without triggering product search', async () => {
      mockPrismaService.aiConfig.findUnique.mockResolvedValue({
        tenantId: 'tenant-1',
        masterEnabled: true,
        provider: 'deepseek',
        model: 'deepseek-chat',
        encryptedApiKey: encryptApiKey('sk-test-key'),
        productSearchEnabled: true,
        maxProductResults: 1,
      });
      mockPrismaService.aiScenario.findMany.mockResolvedValue([]);
      mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
      mockPrismaService.message.findMany.mockResolvedValue([]);

      mockDeepSeekProvider.generate
        .mockResolvedValueOnce({
          content: '',
          toolCalls: [{ id: 'call_order_1', name: 'check_order_status', args: {} }],
          promptTokens: 80,
          completionTokens: 15,
          totalCostUsd: 0.0001,
          latencyMs: 100,
        })
        .mockResolvedValueOnce({
          content: 'Dạ đơn DH-716647 của anh đang giao hàng rồi ạ!',
          promptTokens: 110,
          completionTokens: 25,
          totalCostUsd: 0.0001,
          latencyMs: 120,
        });

      const result = await engineService.generateReply({
        tenantId: 'tenant-1',
        conversationId: 'conv-1',
        customerId: 'cust-1',
        incomingMessage: 'Đơn hàng tôi tới đâu r',
      });

      expect(mockVectorStoreService.searchProducts).not.toHaveBeenCalled();
      expect(mockOrderStatusTool.execute).toHaveBeenCalledWith(
        'tenant-1',
        {},
        { conversationId: 'conv-1', customerId: 'cust-1' },
      );
      expect(result.isHandoverTriggered).toBe(false);
      expect(result.reply).toContain('DH-716647');
      expect(result.reply).toContain('đang giao hàng');
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from '../ai.service';
import { AiEngineService } from '../engine/ai-engine.service';
import { PrismaService } from '../../../infra/prisma.service';
import { GeminiProvider } from '../engine/providers/gemini.provider';
import { OpenAIProvider } from '../engine/providers/openai.provider';
import { ClaudeProvider } from '../engine/providers/claude.provider';
import { DeepSeekProvider } from '../engine/providers/deepseek.provider';
import { ProductSearchTool } from '../engine/tools/product-search.tool';
import { OrderCreationTool } from '../engine/tools/order-creation.tool';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { encryptApiKey, decryptApiKey, maskApiKey } from '../utils/ai-crypto.util';

describe('AiService', () => {
  let service: AiService;
  let prisma: PrismaService;
  let aiEngineService: AiEngineService;

  const mockOrderCreationTool = {
    getToolDeclaration: jest.fn().mockReturnValue({ name: 'create_order' }),
    execute: jest.fn().mockResolvedValue({ success: true }),
  };

  const mockPrismaService = {
    aiConfig: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
    },
    aiPersona: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
    aiScenario: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    aiAuditLog: {
      findMany: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
    customer: {
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
    },
  };

  const mockGeminiProvider = {
    testApiKey: jest.fn().mockResolvedValue({ success: true, latencyMs: 120 }),
    generate: jest.fn(),
  };

  const mockOpenAiProvider = {
    testApiKey: jest.fn().mockResolvedValue({ success: true, latencyMs: 150 }),
    generate: jest.fn(),
  };

  const mockClaudeProvider = {
    testApiKey: jest.fn().mockResolvedValue({ success: true, latencyMs: 180 }),
    generate: jest.fn(),
  };

  const mockDeepSeekProvider = {
    testApiKey: jest.fn().mockResolvedValue({ success: true, latencyMs: 160 }),
    generate: jest.fn(),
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
        AiService,
        AiEngineService,
        ProductSearchTool,
        { provide: OrderCreationTool, useValue: mockOrderCreationTool },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: VectorStoreService, useValue: mockVectorStoreService },
        { provide: GeminiProvider, useValue: mockGeminiProvider },
        { provide: OpenAIProvider, useValue: mockOpenAiProvider },
        { provide: ClaudeProvider, useValue: mockClaudeProvider },
        { provide: DeepSeekProvider, useValue: mockDeepSeekProvider },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
    prisma = module.get<PrismaService>(PrismaService);
    aiEngineService = module.get<AiEngineService>(AiEngineService);
  });

  describe('Crypto Utilities', () => {
    it('should encrypt and decrypt API key properly', () => {
      const rawKey = 'AIzaSyTesting123456789';
      const encrypted = encryptApiKey(rawKey);
      expect(encrypted).not.toBe(rawKey);
      expect(encrypted.split(':')).toHaveLength(3);

      const decrypted = decryptApiKey(encrypted);
      expect(decrypted).toBe(rawKey);
    });

    it('should mask API key correctly', () => {
      const masked = maskApiKey('AIzaSyAbcdef123456');
      expect(masked).toBe('AIzaSy***3456');
    });
  });

  describe('getConfig', () => {
    it('should return masked config if exists', async () => {
      const rawEncrypted = encryptApiKey('AIzaSySecretKey9999');
      mockPrismaService.aiConfig.findUnique.mockResolvedValue({
        tenantId: 'tenant-1',
        masterEnabled: true,
        provider: 'gemini',
        encryptedApiKey: rawEncrypted,
        model: 'gemini-2.0-flash',
        autoReplyLevel: 'L1',
      });

      const config = await service.getConfig('tenant-1');
      expect(config.masterEnabled).toBe(true);
      expect(config.hasApiKey).toBe(true);
      expect(config.apiKey).toContain('***');
      expect(config.encryptedApiKey).toBeUndefined();
    });

    it('should create default config if not found', async () => {
      mockPrismaService.aiConfig.findUnique.mockResolvedValue(null);
      mockPrismaService.aiConfig.create.mockResolvedValue({
        tenantId: 'tenant-1',
        masterEnabled: false,
        provider: 'gemini',
        model: 'gemini-2.0-flash',
        encryptedApiKey: null,
      });

      const config = await service.getConfig('tenant-1');
      expect(config.masterEnabled).toBe(false);
      expect(config.hasApiKey).toBe(false);
      expect(mockPrismaService.aiConfig.create).toHaveBeenCalled();
    });
  });

  describe('updateConfig', () => {
    it('should encrypt and save new API key', async () => {
      mockPrismaService.aiConfig.findUnique.mockResolvedValue(null);
      mockPrismaService.aiConfig.upsert.mockResolvedValue({
        tenantId: 'tenant-1',
        masterEnabled: true,
        provider: 'gemini',
        model: 'gemini-2.0-flash',
      });

      const res = await service.updateConfig('tenant-1', {
        masterEnabled: true,
        apiKey: 'AIzaSyBrandNewKey12345',
      });

      expect(res.success).toBe(true);
      expect(mockPrismaService.aiConfig.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            masterEnabled: true,
            encryptedApiKey: expect.any(String),
          }),
        }),
      );
    });
  });

  describe('testApiKey', () => {
    it('should call gemini testApiKey when provider is gemini', async () => {
      const res = await service.testApiKey('tenant-1', {
        provider: 'gemini',
        apiKey: 'AIzaSyTestKey123',
      });
      expect(res.success).toBe(true);
      expect(mockGeminiProvider.testApiKey).toHaveBeenCalledWith('AIzaSyTestKey123', 'gemini-2.5-flash');
    });
  });

  describe('Personas', () => {
    it('should get personas and seed defaults if empty', async () => {
      mockPrismaService.aiPersona.findMany.mockResolvedValue([]);
      mockPrismaService.aiPersona.create
        .mockResolvedValueOnce({ id: 'p-1', scope: 'shared', name: 'Chung' })
        .mockResolvedValueOnce({ id: 'p-2', scope: 'base', name: 'Mẫu gốc' });

      const personas = await service.getPersonas('tenant-1');
      expect(personas).toHaveLength(2);
      expect(mockPrismaService.aiPersona.create).toHaveBeenCalledTimes(2);
    });

    it('should save and increment persona version when updating', async () => {
      mockPrismaService.aiPersona.findFirst.mockResolvedValue({
        id: 'p-1',
        scope: 'shared',
        name: 'Old Name',
        version: 1,
      });
      mockPrismaService.aiPersona.update.mockResolvedValue({
        id: 'p-1',
        name: 'New Name',
        version: 2,
      });

      const updated = await service.savePersona('tenant-1', 'user-1', {
        scope: 'shared',
        name: 'New Name',
        rolePrompt: 'Role',
        tonePrompt: 'Tone',
        policyPrompt: 'Policy',
      });

      expect(updated.version).toBe(2);
      expect(mockPrismaService.aiPersona.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ version: 2 }),
        }),
      );
    });
  });

  describe('Scenarios', () => {
    it('should create and delete scenarios', async () => {
      mockPrismaService.aiScenario.create.mockResolvedValue({
        id: 'sc-1',
        name: 'Báo giá',
        answer: 'Giá từ 1tr đến 3tr',
      });
      const created = await service.createScenario('tenant-1', 'user-1', {
        name: 'Báo giá',
        keywords: ['giá', 'bao nhiêu'],
        answer: 'Giá từ 1tr đến 3tr',
      });
      expect(created.id).toBe('sc-1');

      mockPrismaService.aiScenario.findFirst.mockResolvedValue({ id: 'sc-1', tenantId: 'tenant-1' });
      mockPrismaService.aiScenario.delete.mockResolvedValue({ id: 'sc-1' });

      const delRes = await service.deleteScenario('tenant-1', 'sc-1');
      expect(delRes.success).toBe(true);
    });
  });
});

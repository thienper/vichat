import { Test, TestingModule } from '@nestjs/testing';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { ShopAIKeyEmbeddingService } from '../vector-store/shopaikey-embedding.service';
import { DocumentParserService } from '../vector-store/document-parser.service';
import { TextSplitterService } from '../vector-store/text-splitter.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('VectorStoreService', () => {
  let service: VectorStoreService;

  const mockPrismaService = {
    knowledgeDocument: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    documentChunk: {
      deleteMany: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
    },
    product: {
      update: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $executeRawUnsafe: jest.fn(),
    $queryRawUnsafe: jest.fn(),
  };

  const mockEmbeddingService = {
    embedText: jest.fn(),
    embedBatch: jest.fn(),
    buildProductTextRepresentation: jest.fn().mockReturnValue('Product Text Representation'),
  };

  const mockDocumentParser = {
    parseBuffer: jest.fn(),
  };

  const mockTextSplitter = {
    splitText: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VectorStoreService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ShopAIKeyEmbeddingService, useValue: mockEmbeddingService },
        { provide: DocumentParserService, useValue: mockDocumentParser },
        { provide: TextSplitterService, useValue: mockTextSplitter },
      ],
    }).compile();

    service = module.get<VectorStoreService>(VectorStoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('upsertProductEmbedding', () => {
    it('should upsert KnowledgeDocument and insert pgvector chunk', async () => {
      const tenantId = 'tenant-1';
      const product = {
        id: 'prod-1',
        code: 'SP001',
        name: 'Khóa vân tay thông minh',
        price: 2500000,
      };

      const mockVector = new Array(1536).fill(0.05);
      mockEmbeddingService.embedText.mockResolvedValue(mockVector);
      mockPrismaService.knowledgeDocument.upsert.mockResolvedValue({ id: 'doc-1' });
      mockPrismaService.documentChunk.deleteMany.mockResolvedValue({ count: 1 });
      mockPrismaService.$executeRawUnsafe.mockResolvedValue(1);
      mockPrismaService.product.update.mockResolvedValue({ id: 'prod-1', isEmbedded: true });

      await service.upsertProductEmbedding(tenantId, product);

      expect(mockEmbeddingService.buildProductTextRepresentation).toHaveBeenCalled();
      expect(mockEmbeddingService.embedText).toHaveBeenCalledWith('Product Text Representation');
      expect(mockPrismaService.knowledgeDocument.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            tenantId_sourceType_sourceId: {
              tenantId,
              sourceType: 'product',
              sourceId: 'prod-1',
            },
          },
        }),
      );
      expect(mockPrismaService.documentChunk.deleteMany).toHaveBeenCalledWith({
        where: { documentId: 'doc-1' },
      });
      expect(mockPrismaService.$executeRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "DocumentChunk"'),
        expect.any(String),
        'doc-1',
        tenantId,
        'Product Text Representation',
        expect.any(Number),
        expect.stringContaining('['),
      );
      expect(mockPrismaService.product.update).toHaveBeenCalledWith({
        where: { id: 'prod-1' },
        data: { isEmbedded: true },
      });
    });
  });

  describe('createDocumentFromText', () => {
    it('should create document, split text, generate batch embeddings, and store pgvector chunks', async () => {
      const tenantId = 'tenant-1';
      const dto = {
        title: 'Chính sách đổi trả',
        content: 'Nội dung chính sách đổi trả hàng hóa trong 7 ngày.',
        sourceType: 'policy',
      };

      mockTextSplitter.splitText.mockReturnValue([
        { index: 0, content: 'Đoạn 1 chính sách đổi trả', tokenCount: 8 },
        { index: 1, content: 'Đoạn 2 điều kiện áp dụng', tokenCount: 8 },
      ]);

      const mockVectors = [
        new Array(1536).fill(0.01),
        new Array(1536).fill(0.02),
      ];
      mockEmbeddingService.embedBatch.mockResolvedValue(mockVectors);

      mockPrismaService.knowledgeDocument.create.mockResolvedValue({
        id: 'doc-policy-1',
        tenantId,
        title: dto.title,
        sourceType: 'policy',
        chunkCount: 2,
      });

      mockPrismaService.$executeRawUnsafe.mockResolvedValue(1);

      const result = await service.createDocumentFromText(tenantId, dto);

      expect(mockTextSplitter.splitText).toHaveBeenCalledWith(dto.content);
      expect(mockEmbeddingService.embedBatch).toHaveBeenCalledWith([
        'Đoạn 1 chính sách đổi trả',
        'Đoạn 2 điều kiện áp dụng',
      ]);
      expect(mockPrismaService.knowledgeDocument.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tenantId,
            title: dto.title,
            sourceType: 'policy',
            content: dto.content,
          }),
        }),
      );
      expect(mockPrismaService.$executeRawUnsafe).toHaveBeenCalledTimes(2);
      expect(result.id).toBe('doc-policy-1');
    });
  });

  describe('createDocumentFromFile', () => {
    it('should parse file buffer, create document, and index chunks', async () => {
      const tenantId = 'tenant-1';
      const fileBuffer = Buffer.from('dummy file data');
      const fileName = 'BaoGia2026.pdf';
      const mimeType = 'application/pdf';

      mockDocumentParser.parseBuffer.mockResolvedValue({
        text: 'Báo giá thiết bị smart home 2026',
        pageCount: 1,
        metadata: { fileName },
      });

      mockTextSplitter.splitText.mockReturnValue([
        { index: 0, content: 'Báo giá thiết bị smart home 2026', tokenCount: 10 },
      ]);

      mockEmbeddingService.embedBatch.mockResolvedValue([new Array(1536).fill(0.03)]);

      mockPrismaService.knowledgeDocument.create.mockResolvedValue({
        id: 'doc-file-1',
        title: 'BaoGia2026.pdf',
        sourceType: 'file',
        chunkCount: 1,
      });

      mockPrismaService.$executeRawUnsafe.mockResolvedValue(1);

      const result = await service.createDocumentFromFile(tenantId, fileBuffer, fileName, mimeType);

      expect(mockDocumentParser.parseBuffer).toHaveBeenCalledWith(fileBuffer, fileName, mimeType);
      expect(mockTextSplitter.splitText).toHaveBeenCalledWith('Báo giá thiết bị smart home 2026');
      expect(mockEmbeddingService.embedBatch).toHaveBeenCalledWith(['Báo giá thiết bị smart home 2026']);
      expect(result.id).toBe('doc-file-1');
    });
  });

  describe('listDocuments', () => {
    it('should list documents for tenant ordered by updatedAt desc', async () => {
      mockPrismaService.knowledgeDocument.findMany.mockResolvedValue([
        { id: 'doc-1', title: 'Tài liệu 1', _count: { chunks: 2 } },
      ]);

      const docs = await service.listDocuments('tenant-1', 'file');

      expect(mockPrismaService.knowledgeDocument.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 'tenant-1', sourceType: 'file' },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(docs).toHaveLength(1);
      expect(docs[0].chunkCount).toBe(2);
    });
  });

  describe('toggleDocumentActive', () => {
    it('should update isActive status', async () => {
      mockPrismaService.knowledgeDocument.findFirst.mockResolvedValue({ id: 'doc-1' });
      mockPrismaService.knowledgeDocument.update.mockResolvedValue({ id: 'doc-1', isActive: false });

      const updated = await service.toggleDocumentActive('tenant-1', 'doc-1', false);

      expect(mockPrismaService.knowledgeDocument.update).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
        data: { isActive: false },
      });
      expect(updated.isActive).toBe(false);
    });
  });

  describe('deleteDocument', () => {
    it('should delete knowledge document and return success', async () => {
      mockPrismaService.knowledgeDocument.findFirst.mockResolvedValue({
        id: 'doc-1',
        sourceType: 'product',
        sourceId: 'prod-1',
      });
      mockPrismaService.knowledgeDocument.delete.mockResolvedValue({ id: 'doc-1' });
      mockPrismaService.product.updateMany.mockResolvedValue({ count: 1 });

      const res = await service.deleteDocument('tenant-1', 'doc-1');

      expect(mockPrismaService.knowledgeDocument.delete).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
      });
      expect(res.success).toBe(true);
    });
  });

  describe('deleteDocumentBySource', () => {
    it('should delete knowledge document and reset product isEmbedded flag', async () => {
      mockPrismaService.knowledgeDocument.findUnique.mockResolvedValue({ id: 'doc-1' });
      mockPrismaService.knowledgeDocument.delete.mockResolvedValue({ id: 'doc-1' });
      mockPrismaService.product.updateMany.mockResolvedValue({ count: 1 });

      await service.deleteDocumentBySource('tenant-1', 'product', 'prod-1');

      expect(mockPrismaService.knowledgeDocument.delete).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
      });
      expect(mockPrismaService.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'prod-1', tenantId: 'tenant-1' },
        data: { isEmbedded: false },
      });
    });
  });

  describe('semanticSearch', () => {
    it('should return empty array for empty query', async () => {
      const results = await service.semanticSearch('tenant-1', '');
      expect(results).toEqual([]);
    });

    it('should query pgvector using cosine distance and return mapped results', async () => {
      const mockVector = new Array(1536).fill(0.01);
      mockEmbeddingService.embedText.mockResolvedValue(mockVector);

      mockPrismaService.$queryRawUnsafe.mockResolvedValue([
        {
          id: 'chunk-1',
          documentId: 'doc-1',
          content: 'Khóa cửa vân tay giá rẻ',
          sourceType: 'product',
          sourceId: 'prod-1',
          title: 'Khóa vân tay',
          metadata: { code: 'SP001' },
          similarity: '0.88',
        },
      ]);

      const results = await service.semanticSearch('tenant-1', 'khóa vân tay');
      expect(results).toHaveLength(1);
      expect(results[0].similarity).toBeCloseTo(0.88);
      expect(results[0].title).toBe('Khóa vân tay');
      expect(mockPrismaService.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY dc.embedding <=>'),
        expect.any(String),
        'tenant-1',
        5,
      );
    });
  });

  describe('getStats', () => {
    it('should return aggregate counts', async () => {
      mockPrismaService.knowledgeDocument.count.mockResolvedValue(10);
      mockPrismaService.documentChunk.count.mockResolvedValue(10);
      mockPrismaService.product.count.mockResolvedValueOnce(8).mockResolvedValueOnce(10);

      const stats = await service.getStats('tenant-1');
      expect(stats).toEqual({
        totalDocuments: 10,
        totalChunks: 10,
        embeddedProductsCount: 8,
        totalProductsCount: 10,
      });
    });
  });
});

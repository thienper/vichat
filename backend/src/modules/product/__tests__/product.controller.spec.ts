import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from '../product.controller';
import { ProductService } from '../product.service';
import { PrismaService } from '../../../infra/prisma.service';
import { VectorStoreService } from '../../ai/vector-store/vector-store.service';

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockPrismaService = {
    $transaction: jest.fn().mockImplementation(async (cb) => cb(mockPrismaService)),
    product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      createMany: jest.fn(),
    },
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
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: VectorStoreService, useValue: mockVectorStoreService },
      ],
    }).compile();

    controller = module.get<ProductController>(ProductController);
    service = module.get<ProductService>(ProductService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of products', async () => {
      const mockList = [
        {
          id: 'prod-1',
          code: 'SP001',
          name: 'Khoá 1',
          price: 100,
          originalPrice: 150,
          ownerAccount: 'Công ty',
          imageUrls: ['img1.jpg'],
          isFeatured: true,
          isSelling: true,
          sharingScope: 'company',
          categoryGroup: 'Khóa',
          unlockFeatures: [],
          customAttributes: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      mockPrismaService.product.findMany.mockResolvedValue(mockList);

      const result = await controller.findAll('tenant-1');

      expect(result).toHaveLength(1);
      expect(result[0].code).toBe('SP001');
      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1' },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const dto = {
        code: 'SP002',
        name: 'Khoá 2',
        price: 200,
      };
      mockPrismaService.product.findUnique.mockResolvedValue(null);
      mockPrismaService.product.create.mockResolvedValue({
        id: 'prod-2',
        tenantId: 'tenant-1',
        ...dto,
        originalPrice: 0,
        ownerAccount: 'Công ty',
        imageCount: 0,
        imageUrls: [],
        isFeatured: false,
        isSelling: true,
        sharingScope: 'company',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await controller.create('tenant-1', 'user-1', dto as any);

      expect(result.id).toBe('prod-2');
      expect(mockPrismaService.product.create).toHaveBeenCalled();
    });
  });

  describe('importProducts', () => {
    it('should import new products in bulk (skip mode)', async () => {
      const dto = {
        items: [
          { code: 'SP100', name: 'Sản phẩm 100', price: 50000 },
          { code: 'SP101', name: 'Sản phẩm 101', price: 60000 },
        ],
        mode: 'skip' as const,
      };

      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.createMany.mockResolvedValue({ count: 2 });

      const result = await controller.importProducts('tenant-1', 'user-1', dto as any);

      expect(result.total).toBe(2);
      expect(result.created).toBe(2);
      expect(result.skipped).toBe(0);
      expect(mockPrismaService.product.createMany).toHaveBeenCalled();
    });

    it('should update existing products when mode is update', async () => {
      const dto = {
        items: [
          { code: 'SP100', name: 'Sản phẩm 100 mới', price: 70000 },
        ],
        mode: 'update' as const,
      };

      mockPrismaService.product.findMany.mockResolvedValue([
        { id: 'prod-100', code: 'SP100', name: 'Sản phẩm 100 cũ', price: 50000 },
      ]);
      mockPrismaService.product.update.mockResolvedValue({
        id: 'prod-100',
        code: 'SP100',
        name: 'Sản phẩm 100 mới',
        price: 70000,
      });

      const result = await controller.importProducts('tenant-1', 'user-1', dto as any);

      expect(result.total).toBe(1);
      expect(result.updated).toBe(1);
      expect(mockPrismaService.product.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'prod-100' },
        }),
      );
    });
  });
});

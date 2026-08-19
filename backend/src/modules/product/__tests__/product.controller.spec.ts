import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from '../product.controller';
import { ProductService } from '../product.service';
import { PrismaService } from '../../../infra/prisma.service';
import { EmbeddingService } from '../../ai/engine/providers/embedding.service';

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockPrismaService = {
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

  const mockEmbeddingService = {
    generateEmbedding: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
    cosineSimilarity: jest.fn().mockReturnValue(0.95),
    buildProductTextRepresentation: jest.fn().mockReturnValue('Product text'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: EmbeddingService, useValue: mockEmbeddingService },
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
});

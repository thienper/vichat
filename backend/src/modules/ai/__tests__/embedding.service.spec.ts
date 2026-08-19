import { Test, TestingModule } from '@nestjs/testing';
import { EmbeddingService } from '../engine/providers/embedding.service';
import { PrismaService } from '../../../infra/prisma.service';

describe('EmbeddingService', () => {
  let service: EmbeddingService;

  const mockPrismaService = {
    aiConfig: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmbeddingService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<EmbeddingService>(EmbeddingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('cosineSimilarity', () => {
    it('should return 1 for identical normalized vectors', () => {
      const vecA = [1, 0, 0];
      const vecB = [1, 0, 0];
      expect(service.cosineSimilarity(vecA, vecB)).toBeCloseTo(1.0);
    });

    it('should return 0 for orthogonal vectors', () => {
      const vecA = [1, 0, 0];
      const vecB = [0, 1, 0];
      expect(service.cosineSimilarity(vecA, vecB)).toBeCloseTo(0.0);
    });

    it('should return 0 for empty or mismatched vectors', () => {
      expect(service.cosineSimilarity([], [])).toBe(0);
      expect(service.cosineSimilarity([1, 2], [1])).toBe(0);
    });
  });

  describe('buildProductTextRepresentation', () => {
    it('should format all product fields into structured string', () => {
      const text = service.buildProductTextRepresentation({
        code: 'SP001',
        name: 'Khóa cửa vân tay thông minh',
        price: 2500000,
        categoryGroup: 'Khóa cửa gỗ',
        unlockFeatures: ['Vân tay', 'Thẻ từ'],
        customAttributes: [{ name: 'Chất liệu', value: 'Hợp kim nhôm' }],
      });

      expect(text).toContain('Mã SP: SP001');
      expect(text).toContain('Khóa cửa vân tay thông minh');
      expect(text).toContain('Khóa cửa gỗ');
      expect(text).toContain('2.500.000');
      expect(text).toContain('Vân tay, Thẻ từ');
      expect(text).toContain('Chất liệu: Hợp kim nhôm');
    });
  });
});

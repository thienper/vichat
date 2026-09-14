import { ShopAIKeyEmbeddingService } from '../vector-store/shopaikey-embedding.service';

describe('ShopAIKeyEmbeddingService', () => {
  let service: ShopAIKeyEmbeddingService;

  beforeEach(() => {
    process.env.SHOPAIKEY_API_KEY = 'test-shopaikey-key';
    service = new ShopAIKeyEmbeddingService();
  });

  afterEach(() => {
    delete process.env.SHOPAIKEY_API_KEY;
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('buildProductTextRepresentation', () => {
    it('should format all product fields into structured Vietnamese string', () => {
      const text = service.buildProductTextRepresentation({
        code: 'SP001',
        name: 'Khóa cửa vân tay thông minh Kaadas',
        description: 'Khóa vân tay cao cấp cho cửa gỗ, chống trộm, tự động khóa sau 3 giây.',
        price: 2500000,
        originalPrice: 3000000,
        categoryGroup: 'Khóa cửa gỗ',
        unlockFeatures: ['Vân tay', 'Thẻ từ', 'Mã số'],
        customAttributes: [
          { name: 'Chất liệu', value: 'Hợp kim nhôm' },
          { name: 'Màu sắc', value: 'Đen nhám' },
        ],
        isFeatured: true,
      });

      expect(text).toContain('Mã sản phẩm: SP001');
      expect(text).toContain('Tên sản phẩm: Khóa cửa vân tay thông minh Kaadas');
      expect(text).toContain('Danh mục: Khóa cửa gỗ');
      expect(text).toContain('Mô tả sản phẩm: Khóa vân tay cao cấp cho cửa gỗ, chống trộm, tự động khóa sau 3 giây.');
      expect(text).toContain('Giá bán: 2.500.000 VNĐ');
      expect(text).toContain('Giá gốc: 3.000.000 VNĐ');
      expect(text).toContain('Tính năng nổi bật: Vân tay, Thẻ từ, Mã số');
      expect(text).toContain('Thông số kỹ thuật: Chất liệu: Hợp kim nhôm | Màu sắc: Đen nhám');
      expect(text).toContain('Sản phẩm nổi bật / bán chạy của cửa hàng');
    });

    it('should handle optional and missing fields gracefully', () => {
      const text = service.buildProductTextRepresentation({
        code: 'SP002',
        name: 'Đèn led',
      });

      expect(text).toContain('Mã sản phẩm: SP002');
      expect(text).toContain('Tên sản phẩm: Đèn led');
      expect(text).not.toContain('Danh mục:');
      expect(text).not.toContain('Giá bán:');
    });
  });

  describe('embedText', () => {
    it('should return empty array for empty or whitespace text', async () => {
      const res1 = await service.embedText('');
      const res2 = await service.embedText('   ');
      expect(res1).toEqual([]);
      expect(res2).toEqual([]);
    });

    it('should call openai embeddings create and return embedding vector', async () => {
      const mockEmbedding = new Array(1536).fill(0.01);
      const mockCreate = jest.fn().mockResolvedValue({
        data: [{ embedding: mockEmbedding }],
      });
      (service as any).openaiClient = {
        embeddings: { create: mockCreate },
      };

      const result = await service.embedText('Khóa cửa thông minh');
      expect(result).toEqual(mockEmbedding);
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'text-embedding-3-small',
          dimensions: 1536,
          input: 'Khóa cửa thông minh',
        }),
      );
    });
  });

  describe('embedBatch', () => {
    it('should return empty array for empty input array', async () => {
      const result = await service.embedBatch([]);
      expect(result).toEqual([]);
    });

    it('should process batch and return ordered vectors', async () => {
      const vec1 = new Array(1536).fill(0.1);
      const vec2 = new Array(1536).fill(0.2);
      const mockCreate = jest.fn().mockResolvedValue({
        data: [
          { index: 0, embedding: vec1 },
          { index: 1, embedding: vec2 },
        ],
      });
      (service as any).openaiClient = {
        embeddings: { create: mockCreate },
      };

      const result = await service.embedBatch(['Sản phẩm 1', 'Sản phẩm 2']);
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(vec1);
      expect(result[1]).toEqual(vec2);
    });
  });
});

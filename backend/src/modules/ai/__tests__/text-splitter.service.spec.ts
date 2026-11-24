import { Test, TestingModule } from '@nestjs/testing';
import { TextSplitterService } from '../vector-store/text-splitter.service';

describe('TextSplitterService', () => {
  let service: TextSplitterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TextSplitterService],
    }).compile();

    service = module.get<TextSplitterService>(TextSplitterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return empty array for empty or whitespace-only text', () => {
    expect(service.splitText('')).toEqual([]);
    expect(service.splitText('   \n\t  ')).toEqual([]);
  });

  it('should return a single chunk if text is smaller than chunkSize', () => {
    const text = 'Chính sách bảo hành sản phẩm trong 12 tháng.';
    const chunks = service.splitText(text, { chunkSize: 500, chunkOverlap: 50 });

    expect(chunks).toHaveLength(1);
    expect(chunks[0].index).toBe(0);
    expect(chunks[0].content).toBe(text);
    expect(chunks[0].tokenCount).toBeGreaterThan(0);
  });

  it('should split long text into multiple chunks with overlap', () => {
    // Generate a long paragraph with paragraphs and sentences
    const sentences = [
      'Điều 1: ViChat là giải pháp AI chăm sóc khách hàng đa kênh tự động cho doanh nghiệp vừa và nhỏ.',
      'Điều 2: Hệ thống hỗ trợ tích hợp Fanpage Facebook, Zalo OA, Shopee, TikTok Shop và Livechat website.',
      'Điều 3: Tính năng phân tích cảm xúc giúp phát hiện khách hàng nóng giận và tự động chuyển giao cho nhân viên.',
      'Điều 4: pgvector hỗ trợ tìm kiếm ngữ nghĩa siêu tốc độ với độ trễ dưới 50ms.',
      'Điều 5: Tự động học từ tài liệu PDF, Word, CSV và ghi chú của doanh nghiệp.',
    ];
    const longText = sentences.join('\n\n');

    const chunks = service.splitText(longText, { chunkSize: 120, chunkOverlap: 30 });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].index).toBe(0);
    expect(chunks[1].index).toBe(1);

    // Verify all chunks have non-empty content and valid tokenCount
    chunks.forEach((chunk) => {
      expect(chunk.content.length).toBeGreaterThan(0);
      expect(chunk.tokenCount).toBeGreaterThan(0);
    });
  });

  it('should preserve content without losing key text during splitting', () => {
    const text = 'Đoạn một có độ dài trung bình.\n\nĐoạn hai giải thích chi tiết.\n\nĐoạn ba kết luận.';
    const chunks = service.splitText(text, { chunkSize: 50, chunkOverlap: 10 });

    const combinedContent = chunks.map((c) => c.content).join(' ');
    expect(combinedContent).toContain('Đoạn một');
    expect(combinedContent).toContain('Đoạn hai');
    expect(combinedContent).toContain('Đoạn ba');
  });

  it('should preserve documentTitle and section headings for ARCH-D unified context', () => {
    const doc = [
      '# Chính sách bảo hành',
      'Bảo hành 12 tháng cho lỗi nhà sản xuất.',
      '## Điều khoản loại trừ',
      'Không áp dụng 1 đổi 1 với lỗi rơi vỡ hoặc vào nước do người dùng.',
    ].join('\n');

    const chunks = service.splitText(doc, {
      chunkSize: 160,
      chunkOverlap: 20,
      documentTitle: 'Sổ tay CSKH ViChat',
      preserveHeadings: true,
    });

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].content).toContain('[Tài liệu: Sổ tay CSKH ViChat | Mục: Chính sách bảo hành]');
    expect(chunks[1].content).toContain('[Tài liệu: Sổ tay CSKH ViChat | Mục: Điều khoản loại trừ]');
  });
});

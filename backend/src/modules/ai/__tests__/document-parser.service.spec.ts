import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DocumentParserService } from '../vector-store/document-parser.service';

// Mock pdf-parse and mammoth
jest.mock('pdf-parse', () => {
  return jest.fn().mockImplementation((buffer: Buffer) => {
    return Promise.resolve({
      text: 'Parsed PDF Content: Quy định bảo hành sản phẩm',
      numpages: 2,
      info: { Title: 'Chính sách bảo hành' },
    });
  });
});

jest.mock('mammoth', () => ({
  extractRawText: jest.fn().mockImplementation(({ buffer }: { buffer: Buffer }) => {
    return Promise.resolve({
      value: 'Parsed DOCX Content: Hướng dẫn sử dụng thiết bị',
      messages: [],
    });
  }),
}));

describe('DocumentParserService', () => {
  let service: DocumentParserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DocumentParserService],
    }).compile();

    service = module.get<DocumentParserService>(DocumentParserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw BadRequestException if buffer is empty', async () => {
    await expect(
      service.parseBuffer(Buffer.from(''), 'test.txt', 'text/plain'),
    ).rejects.toThrow(BadRequestException);
  });

  it('should parse plain text file correctly and remove null bytes', async () => {
    const buffer = Buffer.from('Công ty TNHH ViChat\u0000 - Dịch vụ CSKH đa kênh AI');
    const result = await service.parseBuffer(buffer, 'intro.txt', 'text/plain');

    expect(result.text).toBe('Công ty TNHH ViChat - Dịch vụ CSKH đa kênh AI');
    expect(result.text).not.toContain('\u0000');
    expect(result.metadata?.fileName).toBe('intro.txt');
  });

  it('should parse markdown file correctly', async () => {
    const mdContent = '# Chính sách đổi trả\n- Trong vòng 7 ngày\n- Còn nguyên tem mác';
    const buffer = Buffer.from(mdContent);
    const result = await service.parseBuffer(buffer, 'policy.md');

    expect(result.text).toContain('# Chính sách đổi trả');
    expect(result.text).toContain('- Trong vòng 7 ngày');
  });

  it('should parse CSV file into structured text lines', async () => {
    const csvContent = 'Mã,Tên sản phẩm,Giá\nSP01,Khóa điện tử,2500000\nSP02,Chuông cửa camera,1200000';
    const buffer = Buffer.from(csvContent);
    const result = await service.parseBuffer(buffer, 'products.csv', 'text/csv');

    expect(result.text).toContain('SP01,Khóa điện tử,2500000');
    expect(result.text).toContain('SP02,Chuông cửa camera,1200000');
  });

  it('should parse JSON file into formatted string', async () => {
    const jsonContent = JSON.stringify({
      company: 'ViChat',
      hotline: '1900 1234',
      warranty: '12 tháng',
    });
    const buffer = Buffer.from(jsonContent);
    const result = await service.parseBuffer(buffer, 'info.json', 'application/json');

    expect(result.text).toContain('"company":"ViChat"');
    expect(result.text).toContain('"hotline":"1900 1234"');
  });

  it('should parse PDF file via pdf-parse', async () => {
    const buffer = Buffer.from('%PDF-1.4 dummy pdf content');
    const result = await service.parseBuffer(buffer, 'document.pdf', 'application/pdf');

    expect(result.text).toContain('Parsed PDF Content: Quy định bảo hành sản phẩm');
    expect(result.pageCount).toBe(2);
  });

  it('should parse DOCX file via mammoth', async () => {
    const buffer = Buffer.from('dummy docx binary content');
    const result = await service.parseBuffer(
      buffer,
      'guide.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );

    expect(result.text).toContain('Parsed DOCX Content: Hướng dẫn sử dụng thiết bị');
  });

  it('should fallback to plain text for unknown format without crashing', async () => {
    const content = 'Nội dung file định dạng bất kỳ';
    const buffer = Buffer.from(content);
    const result = await service.parseBuffer(buffer, 'custom.unknown');

    expect(result.text).toBe(content);
  });
});

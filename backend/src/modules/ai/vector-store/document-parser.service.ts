import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as mammoth from 'mammoth';

// Dynamic import or require for pdf-parse to avoid package side-effects in some environments
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse');

export interface ParsedDocumentResult {
  text: string;
  pageCount?: number;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class DocumentParserService {
  private readonly logger = new Logger(DocumentParserService.name);

  /**
   * Trích xuất văn bản từ Buffer dựa trên MIME type hoặc tên file
   */
  async parseBuffer(
    buffer: Buffer,
    fileName: string,
    mimeType?: string,
  ): Promise<ParsedDocumentResult> {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('File tải lên rỗng.');
    }

    const extension = fileName.toLowerCase().split('.').pop() || '';
    this.logger.log(`Bắt đầu trích xuất tài liệu: ${fileName} (MIME: ${mimeType}, Size: ${buffer.length} bytes)`);

    try {
      let rawText = '';
      let pageCount: number | undefined;

      if (mimeType === 'application/pdf' || extension === 'pdf') {
        const pdfData = await pdfParse(buffer);
        rawText = pdfData.text || '';
        pageCount = pdfData.numpages;
      } else if (
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        extension === 'docx'
      ) {
        const docxData = await mammoth.extractRawText({ buffer });
        rawText = docxData.value || '';
      } else if (
        mimeType === 'text/plain' ||
        mimeType === 'text/markdown' ||
        mimeType === 'text/csv' ||
        mimeType === 'application/json' ||
        ['txt', 'md', 'csv', 'json'].includes(extension)
      ) {
        rawText = buffer.toString('utf-8');
      } else {
        // Fallback: thử đọc dưới dạng text utf-8
        try {
          rawText = buffer.toString('utf-8');
          // Kiểm tra xem có chứa nhiều ký tự binary không đọc được không
          // eslint-disable-next-line no-control-regex
          const binaryCharCount = (rawText.match(/[\x00-\x08\x0E-\x1F]/g) || []).length;
          if (binaryCharCount > 50) {
            throw new BadRequestException(
              `Định dạng file ".${extension}" chưa được hỗ trợ. Vui lòng tải lên file PDF, Word (.docx), TXT, Markdown hoặc CSV.`,
            );
          }
        } catch {
          throw new BadRequestException(
            `Định dạng file ".${extension}" chưa được hỗ trợ. Vui lòng tải lên file PDF, Word (.docx), TXT, Markdown hoặc CSV.`,
          );
        }
      }

      const cleanedText = this.cleanText(rawText);

      if (!cleanedText || cleanedText.length < 5) {
        throw new BadRequestException('Tài liệu không chứa nội dung văn bản hợp lệ hoặc là file scan dạng hình ảnh.');
      }

      this.logger.log(`Trích xuất thành công ${cleanedText.length} ký tự từ file ${fileName}`);

      return {
        text: cleanedText,
        pageCount,
        metadata: {
          fileName,
          extension,
          mimeType,
          fileSizeBytes: buffer.length,
          pageCount,
        },
      };
    } catch (err: unknown) {
      if (err instanceof BadRequestException) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Lỗi bóc tách tài liệu ${fileName}: ${msg}`);
      throw new BadRequestException(`Không thể đọc nội dung file ${fileName}: ${msg}`);
    }
  }

  /**
   * Chuẩn hóa văn bản sau khi trích xuất
   */
  private cleanText(raw: string): string {
    if (!raw) return '';

    return raw
      .replace(/\u0000/g, '') // Xóa null bytes (Postgres không nhận \0)
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ') // Gộp khoảng trắng ngang
      .replace(/\n{3,}/g, '\n\n') // Tối đa 2 dấu xuống dòng liên tiếp
      .trim();
  }
}

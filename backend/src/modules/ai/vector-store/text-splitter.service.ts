import { Injectable, Logger } from '@nestjs/common';

export interface ChunkItem {
  index: number;
  content: string;
  tokenCount: number;
}

export interface SplitOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  /** Tiêu đề tài liệu gốc để gắn ngữ cảnh vào mỗi chunk (ARCH-D Mục 3.1.1) */
  documentTitle?: string;
  /** Giữ lại tiêu đề mục (Markdown #, ##, Điều X, Chương X, 1., I.) khi tách đoạn */
  preserveHeadings?: boolean;
}

interface TextSection {
  heading: string | null;
  body: string;
}

const HEADING_LINE_REGEX =
  /^(?:#{1,4}\s+.+|(?:CHƯƠNG|CHUONG|PHẦN|PHAN|MỤC|MUC|ĐIỀU|DIEU)\s+[A-Z0-9IVX]+[:.\s-].*|(?:[IVX]+|\d+(?:\.\d+)*)[.)]\s+[^\n]{3,100})$/i;

@Injectable()
export class TextSplitterService {
  private readonly logger = new Logger(TextSplitterService.name);

  /**
   * Chia văn bản thành các đoạn nhỏ có độ gối đầu (Recursive Character Splitting).
   * Khi `preserveHeadings` hoặc `documentTitle` được bật, bảo toàn ngữ cảnh tiêu đề
   * ở đầu mỗi chunk đúng theo biểu diễn dữ liệu thống nhất ARCH-D.
   */
  splitText(text: string, options?: SplitOptions): ChunkItem[] {
    if (!text || !text.trim()) {
      return [];
    }

    const chunkSize = options?.chunkSize || 800;
    const chunkOverlap = Math.min(options?.chunkOverlap ?? 100, Math.floor(chunkSize / 2));
    const separators = ['\n\n', '\n', '. ', '? ', '! ', '; ', ', ', ' '];
    const cleanTitle = options?.documentTitle?.trim() || '';
    const useStructure = Boolean(options?.preserveHeadings || cleanTitle);

    if (!useStructure) {
      const rawChunks = this.splitRecursive(text.trim(), chunkSize, chunkOverlap, separators);
      return rawChunks.map((content, index) => ({
        index,
        content,
        tokenCount: Math.ceil(content.length / 4),
      }));
    }

    const sections = this.splitIntoSections(text.trim());
    const finalChunks: string[] = [];

    for (const section of sections) {
      const prefixParts: string[] = [];
      if (cleanTitle) prefixParts.push(`Tài liệu: ${cleanTitle}`);
      if (section.heading) prefixParts.push(`Mục: ${section.heading}`);
      const contextPrefix = prefixParts.length > 0 ? `[${prefixParts.join(' | ')}]\n` : '';
      const effectiveBudget = Math.max(120, chunkSize - contextPrefix.length);

      const sectionPieces = this.splitRecursive(
        section.body,
        effectiveBudget,
        Math.min(chunkOverlap, Math.floor(effectiveBudget / 2)),
        separators,
      );

      for (const piece of sectionPieces) {
        const enriched =
          contextPrefix && !piece.startsWith('[Tài liệu:')
            ? `${contextPrefix}${piece}`
            : piece;
        finalChunks.push(enriched.trim());
      }
    }

    return finalChunks
      .filter((c) => c.length > 0)
      .map((content, index) => ({
        index,
        content,
        tokenCount: Math.ceil(content.length / 4),
      }));
  }

  private splitIntoSections(text: string): TextSection[] {
    const lines = text.split(/\r?\n/);
    const sections: TextSection[] = [];
    let currentHeading: string | null = null;
    let buffer: string[] = [];

    const flush = (): void => {
      const body = buffer.join('\n').trim();
      if (body) {
        sections.push({ heading: currentHeading, body });
      }
      buffer = [];
    };

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (trimmed && trimmed.length <= 120 && HEADING_LINE_REGEX.test(trimmed)) {
        flush();
        currentHeading = trimmed.replace(/^#+\s*/, '').trim();
        buffer.push(trimmed);
      } else {
        buffer.push(rawLine);
      }
    }
    flush();

    if (sections.length === 0) {
      return [{ heading: null, body: text }];
    }
    return sections;
  }

  private splitRecursive(
    text: string,
    chunkSize: number,
    chunkOverlap: number,
    separators: string[],
  ): string[] {
    if (text.length <= chunkSize) {
      return [text.trim()];
    }

    // Tìm separator phù hợp nhất xuất hiện trong text
    let chosenSeparator = '';
    for (const sep of separators) {
      if (text.includes(sep)) {
        chosenSeparator = sep;
        break;
      }
    }

    const splits = chosenSeparator ? text.split(chosenSeparator) : text.split('');
    const remainingSeparators = separators.slice(separators.indexOf(chosenSeparator) + 1);

    const chunks: string[] = [];
    let currentChunk = '';

    for (let i = 0; i < splits.length; i++) {
      const piece = splits[i];
      const pieceWithSep = currentChunk ? `${chosenSeparator}${piece}` : piece;

      if ((currentChunk + pieceWithSep).length <= chunkSize) {
        currentChunk += pieceWithSep;
      } else {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }

        // Tạo độ gối đầu (overlap) từ phần cuối của currentChunk
        if (chunkOverlap > 0 && currentChunk.length > chunkOverlap) {
          const overlapText = currentChunk.slice(currentChunk.length - chunkOverlap);
          currentChunk = overlapText + chosenSeparator + piece;
        } else {
          currentChunk = piece;
        }

        // Nếu bản thân một đoạn đơn lẻ vẫn dài hơn chunkSize, đệ quy chia nhỏ tiếp với separator thấp hơn
        if (currentChunk.length > chunkSize && remainingSeparators.length > 0) {
          const subChunks = this.splitRecursive(currentChunk, chunkSize, chunkOverlap, remainingSeparators);
          chunks.push(...subChunks.slice(0, -1));
          currentChunk = subChunks[subChunks.length - 1] || '';
        }
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter((c) => c.length > 0);
  }
}

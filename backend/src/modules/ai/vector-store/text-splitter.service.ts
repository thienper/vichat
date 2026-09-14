import { Injectable, Logger } from '@nestjs/common';

export interface ChunkItem {
  index: number;
  content: string;
  tokenCount: number;
}

export interface SplitOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

@Injectable()
export class TextSplitterService {
  private readonly logger = new Logger(TextSplitterService.name);

  /**
   * Chia văn bản thành các đoạn nhỏ có độ gối đầu (Recursive Character Splitting)
   */
  splitText(text: string, options?: SplitOptions): ChunkItem[] {
    if (!text || !text.trim()) {
      return [];
    }

    const chunkSize = options?.chunkSize || 800;
    const chunkOverlap = Math.min(options?.chunkOverlap ?? 100, Math.floor(chunkSize / 2));

    const separators = ['\n\n', '\n', '. ', '? ', '! ', '; ', ', ', ' '];
    const rawChunks = this.splitRecursive(text.trim(), chunkSize, chunkOverlap, separators);

    return rawChunks.map((content, index) => ({
      index,
      content,
      tokenCount: Math.ceil(content.length / 4),
    }));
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

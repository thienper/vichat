import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infra/prisma.service';
import { decryptApiKey } from '../../utils/ai-crypto.util';

@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tính toán độ tương đồng Cosine giữa 2 vector số
   * Cosine Similarity = (A . B) / (||A|| * ||B||)
   * Trả về giá trị trong khoảng [-1.0, 1.0] (càng gần 1.0 càng khớp ngữ nghĩa)
   */
  cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Tạo vector embedding từ văn bản cho một Tenant cụ thể
   */
  async generateEmbedding(tenantId: string, text: string): Promise<number[] | null> {
    if (!text || !text.trim()) return null;

    const aiConfig = await this.prisma.aiConfig.findUnique({
      where: { tenantId },
    });

    const apiKey = aiConfig?.encryptedApiKey
      ? decryptApiKey(aiConfig.encryptedApiKey)
      : process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || '';

    if (!apiKey) {
      this.logger.warn(`Không tìm thấy API Key để tạo embedding cho tenant ${tenantId}`);
      return null;
    }

    const provider = aiConfig?.provider || 'gemini';

    if (provider === 'openai') {
      return this.generateOpenAiEmbedding(apiKey, text);
    } else {
      return this.generateGeminiEmbedding(apiKey, text);
    }
  }

  /**
   * Gọi OpenAI API text-embedding-3-small (1536 chiều)
   */
  private async generateOpenAiEmbedding(apiKey: string, text: string): Promise<number[] | null> {
    try {
      const res = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: text.slice(0, 8000),
          dimensions: 1536,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        this.logger.error(`Lỗi OpenAI Embedding API (${res.status}): ${errText}`);
        return null;
      }

      const data = await res.json();
      const vector = data?.data?.[0]?.embedding;
      if (Array.isArray(vector) && vector.length > 0) {
        return vector;
      }
      return null;
    } catch (err: any) {
      this.logger.error(`Lỗi kết nối OpenAI Embedding: ${err?.message || err}`);
      return null;
    }
  }

  /**
   * Gọi Google Gemini Embedding API text-embedding-004 (768 chiều)
   */
  private async generateGeminiEmbedding(apiKey: string, text: string): Promise<number[] | null> {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'models/text-embedding-004',
          content: {
            parts: [{ text: text.slice(0, 8000) }],
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        this.logger.error(`Lỗi Gemini Embedding API (${res.status}): ${errText}`);
        return null;
      }

      const data = await res.json();
      const values = data?.embedding?.values;
      if (Array.isArray(values) && values.length > 0) {
        return values;
      }
      return null;
    } catch (err: any) {
      this.logger.error(`Lỗi kết nối Gemini Embedding: ${err?.message || err}`);
      return null;
    }
  }

  /**
   * Tạo chuỗi biểu diễn văn bản chuẩn từ sản phẩm để tính embedding
   */
  buildProductTextRepresentation(product: {
    code: string;
    name: string;
    price?: number;
    categoryGroup?: string | null;
    unlockFeatures?: string[];
    customAttributes?: any;
  }): string {
    const parts: string[] = [
      `Mã SP: ${product.code}`,
      `Tên sản phẩm: ${product.name}`,
    ];

    if (product.categoryGroup) {
      parts.push(`Danh mục: ${product.categoryGroup}`);
    }

    if (product.price && product.price > 0) {
      parts.push(`Giá: ${product.price.toLocaleString('vi-VN')} VND`);
    }

    if (product.unlockFeatures && product.unlockFeatures.length > 0) {
      parts.push(`Đặc điểm / Tính năng: ${product.unlockFeatures.join(', ')}`);
    }

    if (Array.isArray(product.customAttributes)) {
      const attrs = product.customAttributes
        .filter((a: any) => a && a.name && a.value)
        .map((a: any) => `${a.name}: ${a.value}`)
        .join(', ');
      if (attrs) parts.push(`Thuộc tính: ${attrs}`);
    }

    return parts.join('. ');
  }
}

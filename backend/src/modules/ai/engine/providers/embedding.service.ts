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
   * Hỗ trợ OpenAI, Gemini, và tự động fallback sang Local N-Gram Feature Embedding
   * cho các LLM không có API Embedding riêng (DeepSeek, Anthropic, Ollama...)
   */
  async generateEmbedding(tenantId: string, text: string): Promise<number[] | null> {
    if (!text || !text.trim()) return null;

    const aiConfig = await this.prisma.aiConfig.findUnique({
      where: { tenantId },
    });

    const apiKey = aiConfig?.encryptedApiKey
      ? decryptApiKey(aiConfig.encryptedApiKey)
      : process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || process.env.OPENAI_API_KEY || '';

    const provider = aiConfig?.provider || 'gemini';

    // 1. Nếu dùng OpenAI và có key
    if (provider === 'openai' && apiKey) {
      const openAiVec = await this.generateOpenAiEmbedding(apiKey, text);
      if (openAiVec && openAiVec.length > 0) return openAiVec;
    }

    // 2. Nếu dùng Gemini và có key
    if (provider === 'gemini' && apiKey) {
      const geminiVec = await this.generateGeminiEmbedding(apiKey, text);
      if (geminiVec && geminiVec.length > 0) return geminiVec;
    }

    // 3. Fallback thông minh: Dùng Local Feature Hashing / N-Gram Vectorizer (256 chiều)
    // Hoạt động hoàn hảo với DeepSeek, Anthropic và khi offline/không có embedding API riêng
    return this.generateLocalFeatureEmbedding(text, 256);
  }

  /**
   * Tạo vector embedding cục bộ dựa trên Character N-Gram Hashing & L2 Normalization (256 chiều)
   * Giúp hỗ trợ mọi nhà cung cấp LLM (DeepSeek, Anthropic, Ollama, v.v.)
   * mà không cần đến API Embedding riêng, vẫn tính toán Cosine Similarity cực chuẩn!
   */
  generateLocalFeatureEmbedding(text: string, dimensions = 256): number[] {
    const vector = new Array(dimensions).fill(0);
    const clean = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .trim();

    const tokens = clean.split(/\s+/).filter((t) => t.length > 0);

    for (let i = 0; i < tokens.length; i++) {
      const w1 = tokens[i];
      const h1 = Math.abs(this.hashString(w1)) % dimensions;
      vector[h1] += 2.0;

      // Substring character 3-grams cho khả năng tìm kiếm gần đúng / gõ sai chính tả
      for (let j = 0; j <= w1.length - 3; j++) {
        const tri = w1.substring(j, j + 3);
        const hTri = Math.abs(this.hashString(tri)) % dimensions;
        vector[hTri] += 0.6;
      }

      // Bi-gram tokens
      if (i < tokens.length - 1) {
        const w2 = tokens[i + 1];
        const h2 = Math.abs(this.hashString(`${w1}_${w2}`)) % dimensions;
        vector[h2] += 1.5;
      }
    }

    // L2 Normalize
    let sumSq = 0;
    for (let i = 0; i < dimensions; i++) {
      sumSq += vector[i] * vector[i];
    }
    const norm = Math.sqrt(sumSq) || 1;
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }

    return vector;
  }

  private hashString(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) + hash + str.charCodeAt(i);
      hash = hash & hash;
    }
    return hash;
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

import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';

@Injectable()
export class ShopAIKeyEmbeddingService {
  private readonly logger = new Logger(ShopAIKeyEmbeddingService.name);
  private openaiClient: OpenAI | null = null;
  private readonly embeddingModel = 'text-embedding-3-small';
  private readonly dimensions = 1536;

  constructor() {
    const apiKey = process.env.SHOPAIKEY_API_KEY || process.env.OPENAI_API_KEY;
    if (apiKey) {
      this.openaiClient = new OpenAI({
        apiKey,
        baseURL: process.env.SHOPAIKEY_BASE_URL || 'https://api.shopaikey.com/v1',
      });
      this.logger.log('ShopAIKeyEmbeddingService initialized with text-embedding-3-small');
    } else {
      this.logger.warn('SHOPAIKEY_API_KEY not found in environment variables. Embedding will not be available.');
    }
  }

  /**
   * Tạo vector embedding (1536 chiều) cho một đoạn văn bản
   */
  async embedText(text: string): Promise<number[]> {
    if (!text || !text.trim()) {
      return [];
    }

    if (!this.openaiClient) {
      this.logger.error('OpenAI client is not configured for ShopAIKey');
      throw new Error('Embedding provider is not configured. Please set SHOPAIKEY_API_KEY.');
    }

    try {
      const sanitized = text.replace(/\n+/g, ' ').trim().slice(0, 8000);
      const response = await this.openaiClient.embeddings.create({
        model: this.embeddingModel,
        input: sanitized,
        dimensions: this.dimensions,
      });

      const vector = response.data[0]?.embedding;
      if (!vector || vector.length === 0) {
        throw new Error('Received empty embedding from ShopAIKey API');
      }

      return vector;
    } catch (err: any) {
      this.logger.error(`Failed to generate embedding for text: ${err?.message}`, err?.stack);
      throw err;
    }
  }

  /**
   * Tạo vector embeddings hàng loạt (batch) cho mảng văn bản
   */
  async embedBatch(texts: string[]): Promise<number[][]> {
    if (!texts || texts.length === 0) {
      return [];
    }

    if (!this.openaiClient) {
      this.logger.error('OpenAI client is not configured for ShopAIKey');
      throw new Error('Embedding provider is not configured. Please set SHOPAIKEY_API_KEY.');
    }

    const sanitizedTexts = texts.map((t) => (t ? t.replace(/\n+/g, ' ').trim().slice(0, 8000) : ' '));
    const batchSize = 50; // Tránh payload quá lớn
    const results: number[][] = [];

    for (let i = 0; i < sanitizedTexts.length; i += batchSize) {
      const chunk = sanitizedTexts.slice(i, i + batchSize);
      try {
        const response = await this.openaiClient.embeddings.create({
          model: this.embeddingModel,
          input: chunk,
          dimensions: this.dimensions,
        });

        // Sắp xếp theo đúng index trả về
        const sortedChunkVectors = response.data
          .sort((a, b) => a.index - b.index)
          .map((item) => item.embedding);

        results.push(...sortedChunkVectors);
      } catch (err: any) {
        this.logger.error(`Error in embedBatch (indices ${i} to ${i + chunk.length}): ${err?.message}`);
        throw err;
      }
    }

    return results;
  }

  /**
   * Tạo văn bản biểu diễn giàu ngữ nghĩa từ thông tin sản phẩm
   * Đảm bảo bao quát đầy đủ thông tin: Mã, Tên, Giá, Danh mục, Đặc tính, Thuộc tính
   */
  buildProductTextRepresentation(product: {
    code: string;
    name: string;
    description?: string | null;
    price?: number;
    originalPrice?: number;
    categoryGroup?: string | null;
    unlockFeatures?: string[];
    customAttributes?: Array<{ name: string; value: string }> | any;
    isFeatured?: boolean;
    ownerAccount?: string;
  }): string {
    const parts: string[] = [];

    parts.push(`Mã sản phẩm: ${product.code}`);
    parts.push(`Tên sản phẩm: ${product.name}`);

    if (product.categoryGroup) {
      parts.push(`Danh mục: ${product.categoryGroup}`);
    }

    if (product.description && product.description.trim()) {
      parts.push(`Mô tả sản phẩm: ${product.description.trim()}`);
    }

    if (product.price !== undefined) {
      const formattedPrice = new Intl.NumberFormat('vi-VN').format(product.price);
      parts.push(`Giá bán: ${formattedPrice} VNĐ`);
    }

    if (product.originalPrice && product.originalPrice > (product.price || 0)) {
      const formattedOriginalPrice = new Intl.NumberFormat('vi-VN').format(product.originalPrice);
      parts.push(`Giá gốc: ${formattedOriginalPrice} VNĐ`);
    }

    if (product.unlockFeatures && product.unlockFeatures.length > 0) {
      parts.push(`Tính năng nổi bật: ${product.unlockFeatures.join(', ')}`);
    }

    if (product.customAttributes && Array.isArray(product.customAttributes)) {
      const validAttrs = product.customAttributes
        .filter((attr) => attr && attr.name && attr.value)
        .map((attr) => `${attr.name}: ${attr.value}`);
      if (validAttrs.length > 0) {
        parts.push(`Thông số kỹ thuật: ${validAttrs.join(' | ')}`);
      }
    }

    if (product.isFeatured) {
      parts.push('Sản phẩm nổi bật / bán chạy của cửa hàng');
    }

    return parts.join('\n');
  }
}

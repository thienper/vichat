import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiEngineService } from './engine/ai-engine.service';
import { ProductSearchTool } from './engine/tools/product-search.tool';
import { GeminiProvider } from './engine/providers/gemini.provider';
import { OpenAIProvider } from './engine/providers/openai.provider';
import { ClaudeProvider } from './engine/providers/claude.provider';
import { DeepSeekProvider } from './engine/providers/deepseek.provider';
import { AiRateLimiterService } from './engine/ai-rate-limiter.service';
import { ShopAIKeyEmbeddingService } from './vector-store/shopaikey-embedding.service';
import { VectorStoreService } from './vector-store/vector-store.service';
import { DocumentParserService } from './vector-store/document-parser.service';
import { TextSplitterService } from './vector-store/text-splitter.service';

/**
 * AI Assistant Engine Module (Auto-reply, Persona, Product Grounding, Scenarios, pgvector RAG)
 */
@Module({
  controllers: [AiController],
  providers: [
    AiService,
    AiEngineService,
    AiRateLimiterService,
    ProductSearchTool,
    ShopAIKeyEmbeddingService,
    VectorStoreService,
    DocumentParserService,
    TextSplitterService,
    GeminiProvider,
    OpenAIProvider,
    ClaudeProvider,
    DeepSeekProvider,
  ],
  exports: [
    AiService,
    AiEngineService,
    AiRateLimiterService,
    ProductSearchTool,
    ShopAIKeyEmbeddingService,
    VectorStoreService,
    DocumentParserService,
    TextSplitterService,
  ],
})
export class AiModule {}

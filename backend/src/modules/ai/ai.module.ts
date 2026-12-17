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
import { RerankerService } from './vector-store/reranker.service';
import { HybridRetrievalService } from './vector-store/hybrid-retrieval.service';
import { AutoKbService } from './auto-kb/auto-kb.service';
import { MessageVariantsController } from './message-variants/message-variants.controller';
import { MessageVariantsService } from './message-variants/message-variants.service';

import { OrderModule } from '../order/order.module';
import { OrderCreationTool } from './engine/tools/order-creation.tool';
import { OrderStatusTool } from './engine/tools/order-status.tool';

/**
 * AI Assistant Engine Module (Auto-reply, Persona, Product Grounding, Scenarios, ARCH-D Hybrid RAG)
 */
@Module({
  imports: [OrderModule],
  controllers: [AiController, MessageVariantsController],
  providers: [
    AiService,
    AiEngineService,
    AiRateLimiterService,
    AutoKbService,
    MessageVariantsService,
    ProductSearchTool,
    OrderCreationTool,
    OrderStatusTool,
    ShopAIKeyEmbeddingService,
    RerankerService,
    HybridRetrievalService,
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
    OrderCreationTool,
    OrderStatusTool,
    ShopAIKeyEmbeddingService,
    RerankerService,
    HybridRetrievalService,
    VectorStoreService,
    DocumentParserService,
    TextSplitterService,
  ],
})
export class AiModule {}

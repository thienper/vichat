import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiEngineService } from './engine/ai-engine.service';
import { ProductSearchTool } from './engine/tools/product-search.tool';
import { GeminiProvider } from './engine/providers/gemini.provider';
import { OpenAIProvider } from './engine/providers/openai.provider';
import { ClaudeProvider } from './engine/providers/claude.provider';
import { PrismaService } from '../../infra/prisma.service';

import { EmbeddingService } from './engine/providers/embedding.service';

/**
 * AI Assistant Engine Module (Auto-reply, Persona, Product Grounding, Scenarios)
 */
@Module({
  controllers: [AiController],
  providers: [
    AiService,
    AiEngineService,
    ProductSearchTool,
    EmbeddingService,
    GeminiProvider,
    OpenAIProvider,
    ClaudeProvider,
    PrismaService,
  ],
  exports: [AiService, AiEngineService, ProductSearchTool, EmbeddingService],
})
export class AiModule {}

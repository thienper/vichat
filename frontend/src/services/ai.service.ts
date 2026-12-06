import { ApiService } from './api.service';

export interface AutoKbLastRun {
  runDate: string;
  finishedAt: string;
  trigger: 'cron' | 'manual';
  conversationsScanned: number;
  conversationsUsed: number;
  faqsExtracted: number;
  faqsSaved: number;
  costUsd: number;
  dayCostUsd: number;
  stoppedByCostCap: boolean;
  skippedReason?: string;
  error?: string;
}

export interface AiConfig {
  id?: string;
  tenantId?: string;
  masterEnabled: boolean;
  provider: 'gemini' | 'openai' | 'claude' | 'deepseek';
  apiKey: string;
  hasApiKey?: boolean;
  model: string;
  contextMessageCount: number;
  autoReplyLevel: 'L1' | 'L2';
  typingDelayMinSeconds?: number;
  typingDelayMaxSeconds?: number;
  handoverOnComplaint?: boolean;
  productSearchEnabled?: boolean;
  maxProductResults?: number;
  prioritizeFeatured?: boolean;
  allowedCategories?: string[];
  excludedPipelineStages: string[];
  excludedTags: number[];
  autoKbEnabled: boolean;
  cronHour: string;
  costCapPerDay: number;
  minMessagesPerConv: number;
  lookbackHours: number;
  messageDebounceSeconds?: number;
  aiCooldownSeconds?: number;
  aiMaxPerHourPerChannel?: number;
  aiMaxPerDayPerTenant?: number;
}

export interface PersonaItem {
  id?: string;
  scope: 'shared' | 'base' | 'channel';
  channelId?: string;
  name: string;
  rolePrompt?: string;
  tonePrompt?: string;
  policyPrompt?: string;
  rawMarkdown?: string;
  version?: number;
  isActive?: boolean;
}

export interface ScenarioItem {
  id: string;
  name: string;
  matchType: 'keyword' | 'semantic';
  keywords: string[];
  answer: string;
  channelId?: string;
  priority: number;
  isActive: boolean;
}

export type ArchMode = 'ARCH-D' | 'ARCH-C' | 'ARCH-B' | 'ARCH-A';

export interface RetrievalTelemetryChunkSummary {
  id: string;
  title: string;
  sourceType: string;
  sourceId: string | null;
  denseRank?: number;
  sparseRank?: number;
  denseScore?: number;
  sparseScore?: number;
  rrfScore?: number;
  rerankScore?: number;
}

export interface RetrievalTelemetry {
  archMode: ArchMode;
  queryCategory: 'exact_sku' | 'spec_constraint' | 'multi_source' | 'semantic' | 'chitchat';
  rawQuery: string;
  normalizedQuery: string;
  skuTokens: string[];
  specTokens: string[];
  weights: { dense: number; sparse: number };
  rrfAlpha: number;
  filterMs: number;
  denseMs: number;
  sparseMs: number;
  rrfMs: number;
  rerankMs: number;
  totalMs: number;
  denseCount: number;
  sparseCount: number;
  fusedCount: number;
  finalCount: number;
  rerankApplied: boolean;
  rerankProvider: 'jina' | 'siliconflow' | 'cohere' | 'local' | 'none';
  rerankModel: string;
  rerankSkippedReason?: string;
  rerankTokensUsed?: number;
  topChunks: RetrievalTelemetryChunkSummary[];
}

export interface RerankerStatus {
  provider: 'jina' | 'siliconflow' | 'cohere' | 'local' | 'none';
  model: string;
  configured: boolean;
  timeoutMs: number;
}

export interface SandboxChatResponse {
  reply: string;
  level: 'L1' | 'L2';
  productCards: Array<{
    id: string;
    code: string;
    name: string;
    price: number;
    originalPrice?: number;
    imageUrl?: string;
    imageUrls: string[];
    isFeatured: boolean;
    unlockFeatures: string[];
    categoryGroup?: string;
  }>;
  isHandoverTriggered: boolean;
  handoverReason?: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalCostUsd: number;
  latencyMs: number;
  toolCallsExecuted: Array<{ name: string; args: Record<string, unknown> }>;
  matchedScenarioId?: string | null;
  retrievalTelemetry?: RetrievalTelemetry;
  rewrittenQuery?: string;
  promptDebug?: string;
}

export class AiService {
  static async getConfig(): Promise<AiConfig> {
    try {
      return await ApiService.get<AiConfig>('/ai/config');
    } catch {
      return {
        masterEnabled: false,
        provider: 'gemini',
        apiKey: '',
        hasApiKey: false,
        model: 'gemini-2.5-flash',
        contextMessageCount: 30,
        autoReplyLevel: 'L1',
        typingDelayMinSeconds: 2,
        typingDelayMaxSeconds: 5,
        handoverOnComplaint: true,
        productSearchEnabled: true,
        maxProductResults: 3,
        prioritizeFeatured: true,
        allowedCategories: [],
        excludedPipelineStages: ['Chốt', 'Mất KH'],
        excludedTags: [],
        autoKbEnabled: false,
        cronHour: '23:00',
        costCapPerDay: 0.5,
        minMessagesPerConv: 10,
        lookbackHours: 24,
      };
    }
  }

  static async saveConfig(config: Partial<AiConfig>): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>('/ai/config', config);
  }

  static async testApiKey(
    provider: 'gemini' | 'openai' | 'claude' | 'deepseek',
    apiKey?: string,
    model?: string,
  ): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    return ApiService.post<{ success: boolean; latencyMs: number; error?: string }>('/ai/test-key', {
      provider,
      apiKey,
      model,
    });
  }

  static async getPersonas(): Promise<PersonaItem[]> {
    try {
      return await ApiService.get<PersonaItem[]>('/ai/personas');
    } catch {
      return [];
    }
  }

  static async savePersona(persona: PersonaItem): Promise<PersonaItem> {
    return ApiService.post<PersonaItem>('/ai/personas', persona);
  }

  static async getScenarios(): Promise<ScenarioItem[]> {
    try {
      return await ApiService.get<ScenarioItem[]>('/ai/scenarios');
    } catch {
      return [];
    }
  }

  static async createScenario(scenario: Partial<ScenarioItem>): Promise<ScenarioItem> {
    return ApiService.post<ScenarioItem>('/ai/scenarios', scenario);
  }

  static async updateScenario(id: string, scenario: Partial<ScenarioItem>): Promise<ScenarioItem> {
    return ApiService.patch<ScenarioItem>(`/ai/scenarios/${id}`, scenario);
  }

  static async deleteScenario(id: string): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/ai/scenarios/${id}`);
  }

  static async sandboxChat(payload: {
    message: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    channelId?: string;
    overrideProvider?: 'gemini' | 'openai' | 'claude' | 'deepseek';
    overrideModel?: string;
  }): Promise<SandboxChatResponse> {
    return ApiService.post<SandboxChatResponse>('/ai/sandbox', payload);
  }

  static async getIndustryCategories(): Promise<IndustryCategory[]> {
    try {
      return await ApiService.get<IndustryCategory[]>('/ai/industry-categories');
    } catch {
      return [];
    }
  }

  static async getIndustryTemplates(categoryId?: string, search?: string): Promise<IndustryTemplate[]> {
    try {
      const qs = new URLSearchParams();
      if (categoryId && categoryId !== 'all') qs.set('categoryId', categoryId);
      if (search) qs.set('search', search);
      const query = qs.toString();
      return await ApiService.get<IndustryTemplate[]>(`/ai/industry-templates${query ? `?${query}` : ''}`);
    } catch {
      return [];
    }
  }

  // ================= Knowledge Base & pgvector ================= //

  static async getKnowledgeDocuments(sourceType?: string): Promise<KnowledgeDocumentItem[]> {
    try {
      const query = sourceType ? `?sourceType=${encodeURIComponent(sourceType)}` : '';
      return await ApiService.get<KnowledgeDocumentItem[]>(`/ai/knowledge${query}`);
    } catch {
      return [];
    }
  }

  static async getKnowledgeDocument(id: string): Promise<KnowledgeDocumentDetails> {
    return ApiService.get<KnowledgeDocumentDetails>(`/ai/knowledge/${id}`);
  }

  static async uploadKnowledgeFile(file: File, title?: string): Promise<KnowledgeDocumentItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    return ApiService.upload<KnowledgeDocumentItem>('/ai/knowledge/upload', formData);
  }

  static async createKnowledgeText(data: {
    title: string;
    content: string;
    sourceType?: string;
  }): Promise<KnowledgeDocumentItem> {
    return ApiService.post<KnowledgeDocumentItem>('/ai/knowledge/text', data);
  }

  static async toggleKnowledgeActive(id: string, isActive: boolean): Promise<KnowledgeDocumentItem> {
    return ApiService.patch<KnowledgeDocumentItem>(`/ai/knowledge/${id}/toggle`, { isActive });
  }

  static async deleteKnowledgeDocument(id: string): Promise<{ success: boolean; message: string }> {
    return ApiService.delete<{ success: boolean; message: string }>(`/ai/knowledge/${id}`);
  }

  static async reindexKnowledgeDocument(id: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>(`/ai/knowledge/${id}/reindex`, {});
  }

  static async getVectorStats(): Promise<{
    totalDocuments: number;
    totalChunks: number;
    embeddedProductsCount: number;
    totalProductsCount: number;
  }> {
    try {
      return await ApiService.get('/ai/vector/stats');
    } catch {
      return {
        totalDocuments: 0,
        totalChunks: 0,
        embeddedProductsCount: 0,
        totalProductsCount: 0,
      };
    }
  }

  static async getAutoKbStatus(): Promise<AutoKbLastRun | null> {
    return ApiService.get<AutoKbLastRun | null>('/ai/auto-kb/status');
  }

  static async runAutoKb(): Promise<{
    conversationsScanned: number;
    conversationsUsed: number;
    faqsExtracted: number;
    faqsSaved: number;
    costUsd: number;
    stoppedByCostCap: boolean;
    skippedReason?: string;
  }> {
    return ApiService.post('/ai/auto-kb/run');
  }

  static async syncVectorProducts(): Promise<{
    success: boolean;
    totalProducts: number;
    embeddedCount: number;
  }> {
    return ApiService.post('/ai/vector/sync-products');
  }

  static async testVectorSearch(
    query: string,
    topK = 5,
    archMode?: ArchMode,
  ): Promise<VectorSearchResultItem[]> {
    return ApiService.post<VectorSearchResultItem[]>('/ai/vector/search-test', {
      query,
      topK,
      ...(archMode ? { archMode } : {}),
    });
  }

  static async testHybridSearch(
    query: string,
    topK = 5,
    archMode: ArchMode = 'ARCH-D',
    sourceType?: string,
  ): Promise<{ results: VectorSearchResultItem[]; telemetry: RetrievalTelemetry }> {
    return ApiService.post('/ai/vector/hybrid-search-test', {
      query,
      topK,
      archMode,
      ...(sourceType ? { sourceType } : {}),
    });
  }

  static async getRerankerStatus(): Promise<RerankerStatus> {
    try {
      return await ApiService.get<RerankerStatus>('/ai/reranker/status');
    } catch {
      return { provider: 'none', model: 'none', configured: false, timeoutMs: 1500 };
    }
  }
}

export interface KnowledgeDocumentItem {
  id: string;
  tenantId: string;
  title: string;
  sourceType: 'file' | 'custom' | 'product' | 'policy' | 'faq';
  sourceId?: string;
  metadata?: {
    fileName?: string;
    mimeType?: string;
    fileSizeBytes?: number;
    pageCount?: number;
    extension?: string;
    [key: string]: unknown;
  };
  isActive: boolean;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentChunkItem {
  id: string;
  documentId: string;
  content: string;
  chunkIndex: number;
  tokenCount?: number;
  createdAt: string;
}

export interface KnowledgeDocumentDetails {
  id: string;
  title: string;
  sourceType: string;
  sourceId?: string;
  content?: string;
  metadata?: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  chunks: DocumentChunkItem[];
}

export interface VectorSearchResultItem {
  chunkId: string;
  documentId: string;
  content: string;
  sourceType: string;
  sourceId?: string;
  title?: string;
  metadata?: Record<string, unknown>;
  similarity: number;
}

export interface IndustryCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  sortOrder: number;
  _count?: { templates: number };
}

export interface IndustryTemplate {
  id: string;
  categoryId: string;
  title: string;
  icon: string;
  description: string;
  systemPrompt: string;
  sampleFAQs?: any;
  sampleDialogues?: any;
  suggestedTone?: string;
  category?: { id: string; name: string; slug: string; icon: string };
}

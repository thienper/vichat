import { ApiService } from './api.service';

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
  toolCallsExecuted: Array<{ name: string; args: any }>;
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

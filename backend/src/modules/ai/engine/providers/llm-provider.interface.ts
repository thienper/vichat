export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  name?: string;
  toolCalls?: ToolCall[];
}

export interface ToolCall {
  id?: string;
  name: string;
  args: Record<string, any>;
}

export interface LLMGenerateParams {
  apiKey: string;
  model: string;
  systemPrompt: string;
  messages: ChatMessage[];
  tools?: any[];
  temperature?: number;
}

export interface LLMGenerateResult {
  content: string;
  toolCalls?: ToolCall[];
  promptTokens: number;
  completionTokens: number;
  totalCostUsd: number;
  latencyMs: number;
  rawResponse?: any;
}

export interface ILlmProvider {
  name: 'gemini' | 'openai' | 'claude' | 'deepseek';
  generate(params: LLMGenerateParams): Promise<LLMGenerateResult>;
  testApiKey(apiKey: string, model?: string): Promise<{ success: boolean; latencyMs: number; error?: string }>;
}

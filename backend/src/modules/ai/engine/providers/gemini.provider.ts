import { Injectable, Logger } from '@nestjs/common';
import { ILlmProvider, LLMGenerateParams, LLMGenerateResult, ToolCall } from './llm-provider.interface';

@Injectable()
export class GeminiProvider implements ILlmProvider {
  readonly name = 'gemini';
  private readonly logger = new Logger(GeminiProvider.name);

  async generate(params: LLMGenerateParams): Promise<LLMGenerateResult> {
    const startTime = Date.now();
    const model = params.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

    // Convert messages to Gemini format
    const contents: any[] = [];

    for (const msg of params.messages) {
      if (msg.role === 'system') continue; // system handled separately in systemInstruction
      if (msg.role === 'tool') {
        contents.push({
          role: 'function',
          parts: [
            {
              functionResponse: {
                name: msg.name || 'search_products',
                response: {
                  name: msg.name || 'search_products',
                  content: msg.content,
                },
              },
            },
          ],
        });
      } else if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
        const parts: any[] = [];
        if (msg.content) {
          parts.push({ text: msg.content });
        }
        for (const tc of msg.toolCalls) {
          parts.push({
            functionCall: {
              name: tc.name,
              args: typeof tc.args === 'string' ? JSON.parse(tc.args || '{}') : (tc.args || {}),
            },
          });
        }
        contents.push({
          role: 'model',
          parts,
        });
      } else {
        const role = msg.role === 'assistant' ? 'model' : 'user';
        contents.push({
          role,
          parts: [{ text: msg.content }],
        });
      }
    }

    const payload: any = {
      contents,
      systemInstruction: params.systemPrompt
        ? { parts: [{ text: params.systemPrompt }] }
        : undefined,
      generationConfig: {
        temperature: params.temperature ?? 0.4,
        maxOutputTokens: 1024,
      },
    };

    if (params.tools && params.tools.length > 0) {
      payload.tools = [
        {
          functionDeclarations: params.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          })),
        },
      ];
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
        },
        body: JSON.stringify(payload),
        // Phase 1: AbortSignal.timeout cho LLM call. Tránh hold event loop vô hạn
        // khi Gemini chậm (có thể latency 5-15s cho Flash, 30s+ cho Pro).
        signal: AbortSignal.timeout(15_000),
      });

      if (!res.ok) {
        const errBody = await res.text();
        this.logger.error(`Gemini API error [${res.status}]: ${errBody}`);
        throw new Error(`Gemini API error ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const latencyMs = Date.now() - startTime;

      const candidate = data.candidates?.[0];
      const parts = candidate?.content?.parts || [];

      let content = '';
      const toolCalls: ToolCall[] = [];

      for (const part of parts) {
        if (part.text) {
          content += part.text;
        }
        if (part.functionCall) {
          toolCalls.push({
            name: part.functionCall.name,
            args: part.functionCall.args || {},
          });
        }
      }

      const promptTokens = data.usageMetadata?.promptTokenCount || 150;
      const completionTokens = data.usageMetadata?.candidatesTokenCount || 80;
      // Gemini 2.5 Flash pricing (~$0.075 / 1M prompt, $0.30 / 1M completion)
      const costUsd = (promptTokens * 0.000000075) + (completionTokens * 0.0000003);

      return {
        content: content.trim(),
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        promptTokens,
        completionTokens,
        totalCostUsd: Number(costUsd.toFixed(6)),
        latencyMs,
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Gemini call failed: ${err.message}`);
      throw err;
    }
  }

  async testApiKey(apiKey: string, model: string = 'gemini-2.5-flash'): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    // Normalize model name if user provided an older or prefixed name
    const normalizedModel = model === 'gemini-1.5-pro' || model === 'gemini-2.0-flash' || !model
      ? 'gemini-2.5-flash'
      : model.replace(/^models\//, '');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(normalizedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hello' }] }],
        }),
      });

      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errorText = await res.text();
        return { success: false, latencyMs, error: errorText };
      }

      return { success: true, latencyMs };
    } catch (err: any) {
      return { success: false, latencyMs: Date.now() - startTime, error: err.message };
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ILlmProvider, LLMGenerateParams, LLMGenerateResult, ToolCall } from './llm-provider.interface';

@Injectable()
export class DeepSeekProvider implements ILlmProvider {
  readonly name = 'deepseek';
  private readonly logger = new Logger(DeepSeekProvider.name);

  async generate(params: LLMGenerateParams): Promise<LLMGenerateResult> {
    const startTime = Date.now();
    const model = params.model || 'deepseek-chat';
    const url = 'https://api.deepseek.com/chat/completions';

    const messages: any[] = [];
    if (params.systemPrompt) {
      messages.push({ role: 'system', content: params.systemPrompt });
    }

    for (const msg of params.messages) {
      if (msg.role === 'tool') {
        messages.push({
          role: 'tool',
          tool_call_id: msg.toolCallId || 'call_tool_1',
          content: msg.content,
        });
      } else if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
        messages.push({
          role: 'assistant',
          content: msg.content || null,
          tool_calls: msg.toolCalls.map((tc) => ({
            id: tc.id || 'call_tool_1',
            type: 'function',
            function: {
              name: tc.name,
              arguments: typeof tc.args === 'string' ? tc.args : JSON.stringify(tc.args || {}),
            },
          })),
        });
      } else {
        messages.push({
          role: msg.role,
          content: msg.content,
        });
      }
    }

    const payload: any = {
      model,
      messages,
      temperature: params.temperature ?? 0.5,
      max_tokens: 1024,
    };

    if (params.tools && params.tools.length > 0) {
      payload.tools = params.tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.text();
        this.logger.error(`DeepSeek API error [${res.status}]: ${errBody}`);
        throw new Error(`DeepSeek API error ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const latencyMs = Date.now() - startTime;
      const choice = data.choices?.[0]?.message;

      const content = choice?.content || '';
      const toolCalls: ToolCall[] = [];

      if (choice?.tool_calls && Array.isArray(choice.tool_calls)) {
        for (const tc of choice.tool_calls) {
          try {
            toolCalls.push({
              id: tc.id,
              name: tc.function.name,
              args: JSON.parse(tc.function.arguments || '{}'),
            });
          } catch {
            toolCalls.push({
              id: tc.id,
              name: tc.function.name,
              args: {},
            });
          }
        }
      }

      const promptTokens = data.usage?.prompt_tokens || 150;
      const completionTokens = data.usage?.completion_tokens || 80;
      // DeepSeek V3 pricing (~$0.14/1M input, ~$0.28/1M output)
      const costUsd = (promptTokens * 0.00000014) + (completionTokens * 0.00000028);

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
      this.logger.error(`DeepSeek call failed: ${err.message}`);
      throw err;
    }
  }

  async testApiKey(
    apiKey: string,
    model: string = 'deepseek-chat',
  ): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    const url = 'https://api.deepseek.com/chat/completions';

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 5,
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

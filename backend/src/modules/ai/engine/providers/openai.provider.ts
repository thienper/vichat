import { Injectable, Logger } from '@nestjs/common';
import { ILlmProvider, LLMGenerateParams, LLMGenerateResult, ToolCall } from './llm-provider.interface';

@Injectable()
export class OpenAIProvider implements ILlmProvider {
  readonly name = 'openai';
  private readonly logger = new Logger(OpenAIProvider.name);

  async generate(params: LLMGenerateParams): Promise<LLMGenerateResult> {
    const startTime = Date.now();
    const model = params.model || 'gpt-4o-mini';
    const url = 'https://api.openai.com/v1/chat/completions';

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
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errBody = await res.text();
        this.logger.error(`OpenAI API error [${res.status}]: ${errBody}`);
        throw new Error(`OpenAI API error ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const latencyMs = Date.now() - startTime;
      const choice = data.choices?.[0]?.message;

      let content = choice?.content || '';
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
      // gpt-4o-mini pricing (~$0.15/1M in, $0.60/1M out)
      const costUsd = (promptTokens * 0.00000015) + (completionTokens * 0.0000006);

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
      this.logger.error(`OpenAI call failed: ${err.message}`);
      throw err;
    }
  }

  async testApiKey(apiKey: string, model: string = 'gpt-4o-mini'): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    const url = 'https://api.openai.com/v1/chat/completions';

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
        let message = errorText;
        let code = '';
        try {
          const parsed = JSON.parse(errorText) as { error?: { message?: string; code?: string } };
          message = parsed.error?.message || errorText;
          code = parsed.error?.code || '';
        } catch {
          // keep raw text
        }
        if (code === 'insufficient_quota' || code === 'credit_balance_exhausted') {
          message = 'Tài khoản OpenAI đã hết credit/quota. Vui lòng nạp thêm tại platform.openai.com/settings/organization/billing.';
        } else if (res.status === 401) {
          message = 'API Key OpenAI không hợp lệ hoặc đã bị thu hồi.';
        }
        return { success: false, latencyMs, error: message };
      }

      return { success: true, latencyMs };
    } catch (err: any) {
      return { success: false, latencyMs: Date.now() - startTime, error: err.message };
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ILlmProvider, LLMGenerateParams, LLMGenerateResult, ToolCall } from './llm-provider.interface';

@Injectable()
export class ClaudeProvider implements ILlmProvider {
  readonly name = 'claude';
  private readonly logger = new Logger(ClaudeProvider.name);

  async generate(params: LLMGenerateParams): Promise<LLMGenerateResult> {
    const startTime = Date.now();
    const model = params.model || 'claude-3-5-haiku-20241022';
    const url = 'https://api.anthropic.com/v1/messages';

    const messages: any[] = [];
    for (const msg of params.messages) {
      if (msg.role === 'system') continue;
      if (msg.role === 'tool') {
        messages.push({
          role: 'user',
          content: [
            {
              type: 'tool_result',
              tool_use_id: msg.toolCallId || 'call_tool_1',
              content: msg.content,
            },
          ],
        });
      } else if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
        const contents: any[] = [];
        if (msg.content) {
          contents.push({ type: 'text', text: msg.content });
        }
        for (const tc of msg.toolCalls) {
          contents.push({
            type: 'tool_use',
            id: tc.id || 'call_tool_1',
            name: tc.name,
            input: typeof tc.args === 'string' ? JSON.parse(tc.args || '{}') : (tc.args || {}),
          });
        }
        messages.push({
          role: 'assistant',
          content: contents,
        });
      } else {
        messages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        });
      }
    }

    const payload: any = {
      model,
      max_tokens: 1024,
      system: params.systemPrompt,
      messages,
      temperature: params.temperature ?? 0.5,
    };

    if (params.tools && params.tools.length > 0) {
      payload.tools = params.tools.map((t) => ({
        name: t.name,
        description: t.description,
        input_schema: t.parameters,
      }));
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      };
      if (params.apiKey.startsWith('sk-ant-')) {
        headers['x-api-key'] = params.apiKey;
      } else {
        headers['Authorization'] = `Bearer ${params.apiKey}`;
        headers['x-api-key'] = params.apiKey;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errBody = await res.text();
        this.logger.error(`Claude API error [${res.status}]: ${errBody}`);
        throw new Error(`Claude API error ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const latencyMs = Date.now() - startTime;

      let content = '';
      const toolCalls: ToolCall[] = [];

      if (Array.isArray(data.content)) {
        for (const block of data.content) {
          if (block.type === 'text') {
            content += block.text;
          }
          if (block.type === 'tool_use') {
            toolCalls.push({
              id: block.id,
              name: block.name,
              args: block.input || {},
            });
          }
        }
      }

      const promptTokens = data.usage?.input_tokens || 150;
      const completionTokens = data.usage?.output_tokens || 80;
      // Claude Haiku pricing (~$0.80/1M in, $4.00/1M out)
      const costUsd = (promptTokens * 0.0000008) + (completionTokens * 0.000004);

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
      this.logger.error(`Claude call failed: ${err.message}`);
      throw err;
    }
  }

  async testApiKey(apiKey: string, model: string = 'claude-3-5-haiku-20241022'): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    const url = 'https://api.anthropic.com/v1/messages';

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        'x-api-key': apiKey,
      };

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          max_tokens: 5,
          messages: [{ role: 'user', content: 'Ping' }],
        }),
      });

      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errorText = await res.text();
        let message = errorText;
        try {
          const parsed = JSON.parse(errorText) as { error?: { message?: string } };
          message = parsed.error?.message || errorText;
        } catch {
          // keep raw text
        }
        if (res.status === 401) {
          message = 'API Key Claude không hợp lệ hoặc đã bị thu hồi. ' + message;
        } else if (res.status === 400 && /credit balance/i.test(message)) {
          message = 'Tài khoản Anthropic đã hết credit. Vui lòng nạp thêm tại console.anthropic.com.';
        }
        return { success: false, latencyMs, error: message };
      }

      return { success: true, latencyMs };
    } catch (err: any) {
      return { success: false, latencyMs: Date.now() - startTime, error: err.message };
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ILlmProvider, LLMGenerateParams, LLMGenerateResult, ToolCall } from './llm-provider.interface';

@Injectable()
export class DeepSeekProvider implements ILlmProvider {
  readonly name = 'deepseek';
  private readonly logger = new Logger(DeepSeekProvider.name);

  /**
   * Extract tool calls embedded as DSML markup or <tool_call> XML in content text.
   * DeepSeek V3/R1 sometimes emits function calls this way instead of using the API's tool_calls field.
   */
  private parseDsmlToolCalls(text: string): ToolCall[] {
    const extracted: ToolCall[] = [];

    // Pattern 1: DSML-style markup  <｜｜DSML｜｜invoke name="func_name">...<｜｜DSML｜｜parameter name="key"...>value</...>
    const dsmlInvokeRegex = /<[｜|]+DSML[｜|]+invoke\s+name="([^"]+)"[^>]*>(.*?)<\/[｜|]+DSML[｜|]+invoke>/gs;
    const dsmlParamRegex = /<[｜|]+DSML[｜|]+parameter\s+name="([^"]+)"[^>]*>([^<]*)<\/[｜|]+DSML[｜|]+parameter>/g;

    let invokeMatch: RegExpExecArray | null;
    while ((invokeMatch = dsmlInvokeRegex.exec(text)) !== null) {
      const funcName = invokeMatch[1];
      const innerBlock = invokeMatch[2];
      const args: Record<string, any> = {};

      let paramMatch: RegExpExecArray | null;
      while ((paramMatch = dsmlParamRegex.exec(innerBlock)) !== null) {
        const key = paramMatch[1];
        const rawValue = paramMatch[2].trim();
        // Try to parse numbers/booleans
        if (rawValue === 'true') args[key] = true;
        else if (rawValue === 'false') args[key] = false;
        else if (/^\d+(\.\d+)?$/.test(rawValue)) args[key] = Number(rawValue);
        else args[key] = rawValue;
      }

      extracted.push({
        id: `dsml_${funcName}_${Date.now()}`,
        name: funcName,
        args,
      });
    }

    // Pattern 2: <tool_call>{"name": "...", "arguments": {...}}</tool_call>
    const toolCallXmlRegex = /<tool_call>\s*(\{[\s\S]*?\})\s*<\/tool_call>/g;
    let xmlMatch: RegExpExecArray | null;
    while ((xmlMatch = toolCallXmlRegex.exec(text)) !== null) {
      try {
        const parsed = JSON.parse(xmlMatch[1]);
        extracted.push({
          id: `tc_${parsed.name || 'unknown'}_${Date.now()}`,
          name: parsed.name || '',
          args: parsed.arguments || parsed.parameters || {},
        });
      } catch {
        this.logger.warn(`Failed to parse <tool_call> JSON: ${xmlMatch[1]}`);
      }
    }

    return extracted;
  }

  /**
   * Remove internal markup (DSML tags, <think> blocks, <tool_call> blocks, stray code fences)
   * so customers only see clean conversational text.
   */
  private sanitizeContent(text: string): string {
    if (!text) return '';
    let cleaned = text;

    // Remove <think>...</think> reasoning blocks
    cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '');

    // Remove entire DSML tool_calls blocks
    cleaned = cleaned.replace(/<[｜|]+DSML[｜|]+tool_calls>[\s\S]*?<\/[｜|]+DSML[｜|]+tool_calls>/g, '');

    // Remove standalone DSML invoke blocks
    cleaned = cleaned.replace(/<[｜|]+DSML[｜|]+invoke[\s\S]*?<\/[｜|]+DSML[｜|]+invoke>/g, '');

    // Remove any remaining DSML-like tags
    cleaned = cleaned.replace(/<\/?[｜|]+DSML[｜|]+[^>]*>/g, '');

    // Remove <tool_call>...</tool_call>
    cleaned = cleaned.replace(/<tool_call>[\s\S]*?<\/tool_call>/g, '');

    // Remove stray markdown code fences wrapping JSON tool calls
    cleaned = cleaned.replace(/```(?:json)?\s*\{\s*"name"\s*:.*?\}\s*```/gs, '');

    // Collapse excessive whitespace / newlines left behind
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

    return cleaned;
  }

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
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errBody = await res.text();
        this.logger.error(`DeepSeek API error [${res.status}]: ${errBody}`);
        throw new Error(`DeepSeek API error ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const latencyMs = Date.now() - startTime;
      const choice = data.choices?.[0]?.message;

      const rawContent = choice?.content || '';
      const toolCalls: ToolCall[] = [];

      // 1. Parse official API tool_calls field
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

      // 2. Extract DSML / <tool_call> markup embedded in content text (DeepSeek V3/R1 quirk)
      if (toolCalls.length === 0 && rawContent) {
        const embeddedCalls = this.parseDsmlToolCalls(rawContent);
        if (embeddedCalls.length > 0) {
          this.logger.warn(`Extracted ${embeddedCalls.length} embedded DSML/tool_call(s) from DeepSeek content text`);
          toolCalls.push(...embeddedCalls);
        }
      }

      // 3. Sanitize content: remove any remaining internal markup
      const content = this.sanitizeContent(rawContent);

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

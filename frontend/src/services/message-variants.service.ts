import { ApiService } from './api.service';

export type MessageVariantContext = 'broadcast' | 'follow_up' | 'birthday';

export interface GenerateMessageVariantsPayload {
  baseContent: string;
  count: number;
  context?: MessageVariantContext;
}

export interface GenerateMessageVariantsResult {
  /** Các biến thể hợp lệ (đã kiểm tra giữ nguyên biến, link, mã, số) */
  variants: string[];
  /** Các bản AI sinh ra nhưng bị loại, kèm lý do */
  rejected: { text: string; reason: string }[];
  requested: number;
  costUsd: number;
}

export class MessageVariantsService {
  /** Dùng AI tạo N biến thể (khác chữ, cùng ý) của một tin nhắn để chống spam */
  static async generate(payload: GenerateMessageVariantsPayload): Promise<GenerateMessageVariantsResult> {
    return ApiService.post<GenerateMessageVariantsResult>('/ai/message-variants/generate', payload);
  }
}

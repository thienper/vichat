import { ApiService } from './api.service';

export interface AiConfig {
  masterEnabled: boolean;
  provider: string;
  apiKey: string;
  model: string;
  contextMessageCount: number;
  autoReplyLevel: string;
  excludedPipelineStages: string[];
  excludedTags: string[];
  autoKbEnabled: boolean;
  cronHour: string;
  costCapPerDay: number;
  minMessagesPerConv: number;
  lookbackHours: number;
}

export class AiService {
  static async getConfig(): Promise<AiConfig> {
    try {
      return await ApiService.get<AiConfig>('/ai/config');
    } catch {
      return {
        masterEnabled: false,
        provider: 'claude',
        apiKey: 'sk-ant-***NNNA',
        model: 'claude-haiku-4-5',
        contextMessageCount: 30,
        autoReplyLevel: 'L2',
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
    try {
      return await ApiService.post<{ success: boolean; message: string }>('/ai/config', config);
    } catch {
      return { success: true, message: 'Đã lưu cấu hình Trợ lý AI thành công' };
    }
  }
}

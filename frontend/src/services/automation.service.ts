import { ApiService } from './api.service';

// ── Types for Broadcast Campaign ──
export interface AudienceFilter {
  tagIds?: number[];
  groupIds?: string[];
  customerIds?: string[];
  gender?: string;
}

export interface CampaignItem {
  id: string;
  name: string;
  type: string;
  platform: string;
  channelId?: string | null;
  audienceType: string;
  audienceFilter?: AudienceFilter | null;
  messageContent?: string | null;
  /** Biến thể AI chống spam (rỗng = gửi messageContent) */
  messageVariants?: string[] | null;
  mediaUrl?: string | null;
  scheduledAt?: string | null;
  isImmediate?: boolean;
  intervalSeconds?: number;
  status: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  progress?: string;
  scheduleText?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampaignPayload {
  name: string;
  type?: string;
  platform?: string;
  channelId?: string;
  audienceType?: string;
  audienceFilter?: AudienceFilter;
  messageContent?: string;
  messageVariants?: string[];
  mediaUrl?: string;
  scheduledAt?: string;
  isImmediate?: boolean;
  intervalSeconds?: number;
}

export interface EstimateAudiencePayload {
  platform?: string;
  channelId?: string;
  audienceType?: string;
  audienceFilter?: AudienceFilter;
}

// ── Types for Follow-up Rules ──
export interface FollowUpStep {
  stepNumber: number;
  delayHours: number;
  content: string;
  mediaUrl?: string;
  /** Biến thể AI chống spam của bước này (rỗng = gửi content) */
  variants?: string[];
}

export interface FollowUpRule {
  id: string;
  name: string;
  condition: string;
  delayHours: number;
  maxTimes: number;
  steps?: FollowUpStep[] | null;
  messageTemplate?: string | null;
  channelIds: string[];
  excludeTagIds?: number[];
  isEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateFollowUpRulePayload {
  name: string;
  condition?: string;
  delayHours?: number;
  maxTimes?: number;
  steps?: FollowUpStep[];
  messageTemplate?: string;
  channelIds?: string[];
  excludeTagIds?: number[];
  isEnabled?: boolean;
}

// ── Types for Birthday Automation ──
export interface BirthdayConfig {
  id?: string;
  isEnabled: boolean;
  messageTemplate: string;
  /** Biến thể AI chống spam (rỗng = gửi messageTemplate) */
  messageVariants?: string[] | null;
  sendHour: string;
  minBirthYear?: number | null;
  maxBirthYear?: number | null;
  channelIds: string[];
}

export interface TodayBirthdayStats {
  totalToday: number;
  sentToday: number;
  pendingToday: number;
}

export class AutomationService {
  // ── Broadcast Campaign APIs ──

  static async getCampaigns(): Promise<CampaignItem[]> {
    try {
      return await ApiService.get<CampaignItem[]>('/broadcast/campaigns');
    } catch {
      return [];
    }
  }

  static async getCampaignById(id: string): Promise<CampaignItem> {
    return ApiService.get<CampaignItem>(`/broadcast/campaigns/${id}`);
  }

  static async estimateAudience(payload: EstimateAudiencePayload): Promise<{ count: number; customerIds: string[] }> {
    return ApiService.post<{ count: number; customerIds: string[] }>('/broadcast/estimate-audience', payload);
  }

  static async createCampaign(payload: CreateCampaignPayload): Promise<CampaignItem> {
    return ApiService.post<CampaignItem>('/broadcast/campaigns', payload);
  }

  static async updateCampaign(id: string, payload: Partial<CreateCampaignPayload>): Promise<CampaignItem> {
    return ApiService.patch<CampaignItem>(`/broadcast/campaigns/${id}`, payload);
  }

  static async scheduleCampaign(id: string): Promise<CampaignItem> {
    return ApiService.post<CampaignItem>(`/broadcast/campaigns/${id}/schedule`, {});
  }

  static async cancelCampaign(id: string): Promise<CampaignItem> {
    return ApiService.post<CampaignItem>(`/broadcast/campaigns/${id}/cancel`, {});
  }

  static async deleteCampaign(id: string): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/broadcast/campaigns/${id}`);
  }

  // ── Follow-up Automation APIs ──

  static async getFollowUpRules(): Promise<FollowUpRule[]> {
    try {
      return await ApiService.get<FollowUpRule[]>('/follow-up/rules');
    } catch {
      return [];
    }
  }

  static async getFollowUpRuleById(id: string): Promise<FollowUpRule> {
    return ApiService.get<FollowUpRule>(`/follow-up/rules/${id}`);
  }

  static async createFollowUpRule(payload: CreateFollowUpRulePayload): Promise<FollowUpRule> {
    return ApiService.post<FollowUpRule>('/follow-up/rules', payload);
  }

  static async updateFollowUpRule(id: string, payload: Partial<CreateFollowUpRulePayload>): Promise<FollowUpRule> {
    return ApiService.patch<FollowUpRule>(`/follow-up/rules/${id}`, payload);
  }

  static async toggleFollowUpRule(id: string, isEnabled?: boolean): Promise<FollowUpRule> {
    return ApiService.post<FollowUpRule>(`/follow-up/rules/${id}/toggle`, { isEnabled });
  }

  static async deleteFollowUpRule(id: string): Promise<{ success: boolean }> {
    return ApiService.delete<{ success: boolean }>(`/follow-up/rules/${id}`);
  }

  static async runFollowUpNow(): Promise<{ processed: number; sent: number; failed: number }> {
    return ApiService.post<{ processed: number; sent: number; failed: number }>('/follow-up/run-now', {});
  }

  // ── Birthday Automation APIs ──

  static async getBirthdayConfig(): Promise<BirthdayConfig> {
    try {
      return await ApiService.get<BirthdayConfig>('/birthday/config');
    } catch {
      return {
        isEnabled: true,
        messageTemplate:
          'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
        sendHour: '08:00',
        minBirthYear: 1980,
        maxBirthYear: 2010,
        channelIds: [],
      };
    }
  }

  static async saveBirthdayConfig(payload: Partial<BirthdayConfig>): Promise<BirthdayConfig> {
    return ApiService.post<BirthdayConfig>('/birthday/config', payload);
  }

  static async getTodayBirthdayStats(): Promise<TodayBirthdayStats> {
    try {
      return await ApiService.get<TodayBirthdayStats>('/birthday/today-stats');
    } catch {
      return { totalToday: 0, sentToday: 0, pendingToday: 0 };
    }
  }

  static async runBirthdayNow(): Promise<{ processed: number; sent: number; failed: number }> {
    return ApiService.post<{ processed: number; sent: number; failed: number }>('/birthday/run-now', {});
  }

  static async sendBirthdayTest(conversationId: string, template?: string): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>('/birthday/send-test', {
      conversationId,
      template,
    });
  }
}

import { ApiService } from './api.service';

export interface CampaignItem {
  id: string;
  name: string;
  type: string;
  platform: string;
  schedule: string;
  status: string;
  progress: string;
}

export interface FollowUpRule {
  id: string;
  name: string;
  condition: string;
  delayHours: number;
  maxTimes: number;
  accounts: string;
  status: string;
}

export interface BirthdayConfig {
  enabled: boolean;
  template: string;
  sendHour: string;
  minYear: string;
  maxYear: string;
  selectedAccounts: string[];
}

export class AutomationService {
  static async getCampaigns(): Promise<CampaignItem[]> {
    try {
      return await ApiService.get<CampaignItem[]>('/automation/campaigns');
    } catch {
      return [];
    }
  }

  static async getFollowUpRules(): Promise<FollowUpRule[]> {
    try {
      return await ApiService.get<FollowUpRule[]>('/automation/followup-rules');
    } catch {
      return [];
    }
  }

  static async getBirthdayConfig(): Promise<BirthdayConfig> {
    try {
      return await ApiService.get<BirthdayConfig>('/automation/birthday');
    } catch {
      return {
        enabled: true,
        template: 'Chúc mừng sinh nhật {ten}! Shop kính chúc anh/chị một ngày thật vui vẻ, nhiều sức khoẻ và may mắn. Cảm ơn anh/chị đã luôn tin tưởng shop ạ.',
        sendHour: '8:00',
        minYear: '',
        maxYear: '',
        selectedAccounts: ['Nguyen Thi Ha'],
      };
    }
  }
}

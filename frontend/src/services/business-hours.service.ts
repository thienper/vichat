import { ApiService } from './api.service';

export interface BusinessHoursDay {
  /** 0 = Chủ nhật ... 6 = Thứ 7. */
  dayOfWeek: number;
  /** "HH:mm", 24h. */
  start: string;
  end: string;
}

export interface BusinessHoursConfig {
  enabled: boolean;
  timezone: string;
  schedule: BusinessHoursDay[];
  autoReplyMessage: string;
}

export class BusinessHoursService {
  static async getConfig(): Promise<BusinessHoursConfig> {
    return ApiService.get('/business-hours');
  }

  /** Chỉ OrgAdmin — backend tự chặn role khác. */
  static async updateConfig(patch: Partial<BusinessHoursConfig>): Promise<BusinessHoursConfig> {
    return ApiService.put('/business-hours', patch);
  }
}

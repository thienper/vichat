import { ApiService } from './api.service';

export interface AntiBanConfig {
  id?: string;
  enabled: boolean;
  workHoursEnabled: boolean;
  workHoursFrom: string;
  workHoursTo: string;
  dailyCapOut: number;
  /** Giãn cách NGẪU NHIÊN giữa 2 tin: từ minIntervalSec đến maxIntervalSec (giây) */
  minIntervalSec: number;
  maxIntervalSec: number;
}

export interface AntiBanStats {
  config: AntiBanConfig;
  todayOutboundCount: number;
  remainingQuota: number;
  isWithinWorkHours: boolean;
}

export class AntiBanService {
  /**
   * Lấy cấu hình anti-ban
   */
  static async getConfig(): Promise<AntiBanConfig> {
    try {
      return await ApiService.get<AntiBanConfig>('/anti-ban/config');
    } catch {
      return {
        enabled: true,
        workHoursEnabled: true,
        workHoursFrom: '07:00 AM',
        workHoursTo: '11:30 PM',
        dailyCapOut: 500,
        minIntervalSec: 20,
        maxIntervalSec: 40,
      };
    }
  }

  /**
   * Lưu / cập nhật cấu hình anti-ban
   */
  static async saveConfig(config: Partial<AntiBanConfig>): Promise<AntiBanConfig> {
    return ApiService.post<AntiBanConfig>('/anti-ban/config', config);
  }

  /**
   * Lấy thống kê số tin đã gửi hôm nay và hạn mức an toàn
   */
  static async getStats(): Promise<AntiBanStats | null> {
    try {
      return await ApiService.get<AntiBanStats>('/anti-ban/stats');
    } catch {
      return null;
    }
  }
}

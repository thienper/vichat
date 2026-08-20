import { ApiService } from './api.service';

export interface AntiBanConfig {
  id?: string;
  enabled: boolean;
  workHoursEnabled: boolean;
  workHoursFrom: string;
  workHoursTo: string;
  dailyCapOut: number;
  minIntervalSec: number;
  warmUpDays: number;
  warmUpCapDays1to7: number;
  warmUpCapDays8to40: number;
  burstMaxMessages: number;
  burstSec: number;
  duplicateMaxCustomers: number;
  duplicateSec: number;
  phoneLookupMaxPer10Min: number;
  bannerBurstRed: number;
  bannerCapPercentRed: number;
  bannerCapPercentYellow: number;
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
        minIntervalSec: 3,
        warmUpDays: 40,
        warmUpCapDays1to7: 58,
        warmUpCapDays8to40: 500,
        burstMaxMessages: 40,
        burstSec: 240,
        duplicateMaxCustomers: 5,
        duplicateSec: 3600,
        phoneLookupMaxPer10Min: 5,
        bannerBurstRed: 8,
        bannerCapPercentRed: 80,
        bannerCapPercentYellow: 50,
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

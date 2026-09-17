import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { SaveAntiBanConfigDto } from './dto/save-anti-ban-config.dto';
import { AntiBanConfig } from '@prisma/client';

export interface AntiBanCheckResult {
  allowed: boolean;
  reason?: string;
  /** Khoảng cách tối thiểu (giây) phải đợi trước khi được gửi tiếp — set khi
   *  checkCanSend bị deny vì lý do minInterval (chưa đủ thời gian từ tin trước).
   *  Worker dùng cho RateLimitError.retryAfterSeconds để moveToDelayed đúng delay. */
  waitSeconds?: number;
  /** Alias semantic của `waitSeconds` cho Bull worker (F-3): giá trị này được
   *  copy sang RateLimitError.retryAfterSeconds khi anti-ban deny. Mặc định 60s
   *  nếu không set. */
  retryAfterSeconds?: number;
}

export interface AntiBanStatsResponse {
  config: AntiBanConfig;
  todayOutboundCount: number;
  remainingQuota: number;
  isWithinWorkHours: boolean;
}

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);

  // In-memory channel last message timestamps to prevent rapid-fire bursts
  private readonly channelLastSendTime = new Map<string, number>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lấy cấu hình anti-ban của tenant (tự động tạo mặc định nếu chưa tồn tại)
   */
  async getConfig(tenantId: string): Promise<AntiBanConfig> {
    let config = await this.prisma.antiBanConfig.findUnique({
      where: { tenantId },
    });

    if (!config) {
      config = await this.prisma.antiBanConfig.create({
        data: {
          tenantId,
          enabled: true,
          workHoursEnabled: true,
          workHoursFrom: '07:00 AM',
          workHoursTo: '11:30 PM',
          dailyCapOut: 500,
          minIntervalSec: 10,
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
        },
      });
      this.logger.log(`Đã khởi tạo cấu hình anti-ban mặc định cho tenant [${tenantId}]`);
    }

    return config;
  }

  /**
   * Cập nhật cấu hình anti-ban
   */
  async saveConfig(tenantId: string, dto: SaveAntiBanConfigDto): Promise<AntiBanConfig> {
    const updated = await this.prisma.antiBanConfig.upsert({
      where: { tenantId },
      create: {
        tenantId,
        enabled: dto.enabled ?? true,
        workHoursEnabled: dto.workHoursEnabled ?? true,
        workHoursFrom: dto.workHoursFrom ?? '07:00 AM',
        workHoursTo: dto.workHoursTo ?? '11:30 PM',
        dailyCapOut: dto.dailyCapOut ?? 500,
        minIntervalSec: dto.minIntervalSec ?? 3,
        warmUpDays: dto.warmUpDays ?? 40,
        warmUpCapDays1to7: dto.warmUpCapDays1to7 ?? 58,
        warmUpCapDays8to40: dto.warmUpCapDays8to40 ?? 500,
        burstMaxMessages: dto.burstMaxMessages ?? 40,
        burstSec: dto.burstSec ?? 240,
        duplicateMaxCustomers: dto.duplicateMaxCustomers ?? 5,
        duplicateSec: dto.duplicateSec ?? 3600,
        phoneLookupMaxPer10Min: dto.phoneLookupMaxPer10Min ?? 5,
        bannerBurstRed: dto.bannerBurstRed ?? 8,
        bannerCapPercentRed: dto.bannerCapPercentRed ?? 80,
        bannerCapPercentYellow: dto.bannerCapPercentYellow ?? 50,
      },
      update: {
        ...(dto.enabled !== undefined && { enabled: dto.enabled }),
        ...(dto.workHoursEnabled !== undefined && { workHoursEnabled: dto.workHoursEnabled }),
        ...(dto.workHoursFrom !== undefined && { workHoursFrom: dto.workHoursFrom }),
        ...(dto.workHoursTo !== undefined && { workHoursTo: dto.workHoursTo }),
        ...(dto.dailyCapOut !== undefined && { dailyCapOut: dto.dailyCapOut }),
        ...(dto.minIntervalSec !== undefined && { minIntervalSec: dto.minIntervalSec }),
        ...(dto.warmUpDays !== undefined && { warmUpDays: dto.warmUpDays }),
        ...(dto.warmUpCapDays1to7 !== undefined && { warmUpCapDays1to7: dto.warmUpCapDays1to7 }),
        ...(dto.warmUpCapDays8to40 !== undefined && { warmUpCapDays8to40: dto.warmUpCapDays8to40 }),
        ...(dto.burstMaxMessages !== undefined && { burstMaxMessages: dto.burstMaxMessages }),
        ...(dto.burstSec !== undefined && { burstSec: dto.burstSec }),
        ...(dto.duplicateMaxCustomers !== undefined && { duplicateMaxCustomers: dto.duplicateMaxCustomers }),
        ...(dto.duplicateSec !== undefined && { duplicateSec: dto.duplicateSec }),
        ...(dto.phoneLookupMaxPer10Min !== undefined && { phoneLookupMaxPer10Min: dto.phoneLookupMaxPer10Min }),
        ...(dto.bannerBurstRed !== undefined && { bannerBurstRed: dto.bannerBurstRed }),
        ...(dto.bannerCapPercentRed !== undefined && { bannerCapPercentRed: dto.bannerCapPercentRed }),
        ...(dto.bannerCapPercentYellow !== undefined && { bannerCapPercentYellow: dto.bannerCapPercentYellow }),
      },
    });

    this.logger.log(`Đã cập nhật cấu hình anti-ban cho tenant [${tenantId}]`);
    return updated;
  }

  /**
   * Lấy thống kê gửi tin hôm nay & hạn mức anti-ban
   */
  async getStats(tenantId: string): Promise<AntiBanStatsResponse> {
    const config = await this.getConfig(tenantId);
    
    // Tính tổng số tin outbound gửi hôm nay từ bảng Message
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const todayOutboundCount = await this.prisma.message.count({
      where: {
        tenantId,
        direction: 'outbound',
        createdAt: { gte: startOfDay },
      },
    });

    const isWithinWorkHours = this.checkWorkHours(config.workHoursFrom, config.workHoursTo);
    const remainingQuota = Math.max(0, config.dailyCapOut - todayOutboundCount);

    return {
      config,
      todayOutboundCount,
      remainingQuota,
      isWithinWorkHours,
    };
  }

  /**
   * Kiểm tra xem một tin nhắn có được phép gửi lúc này hay không
   */
  async checkCanSend(tenantId: string, channelId?: string): Promise<AntiBanCheckResult> {
    const config = await this.getConfig(tenantId);

    if (!config.enabled) {
      return { allowed: true };
    }

    // 1. Kiểm tra khung giờ làm việc
    if (config.workHoursEnabled) {
      const isWithinHours = this.checkWorkHours(config.workHoursFrom, config.workHoursTo);
      if (!isWithinHours) {
        return {
          allowed: false,
          reason: `Ngoài khung giờ gửi tin an toàn (${config.workHoursFrom} - ${config.workHoursTo}). Tránh làm phiền và bảo vệ tài khoản khỏi quét spam.`,
        };
      }
    }

    // 2. Kiểm tra giới hạn gửi tin trong ngày
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const todayCount = await this.prisma.message.count({
      where: {
        tenantId,
        direction: 'outbound',
        createdAt: { gte: startOfDay },
      },
    });

    if (todayCount >= config.dailyCapOut) {
      return {
        allowed: false,
        reason: `Đã đạt giới hạn gửi tin tối đa trong ngày (${config.dailyCapOut} tin/ngày) theo cấu hình Anti-ban.`,
      };
    }

    // 3. Kiểm tra khoảng cách tối thiểu giữa 2 tin (min interval)
    if (channelId) {
      const lastSend = this.channelLastSendTime.get(channelId);
      if (lastSend) {
        const elapsedSec = (Date.now() - lastSend) / 1000;
        if (elapsedSec < config.minIntervalSec) {
          const waitSeconds = Math.ceil(config.minIntervalSec - elapsedSec);
          return {
            allowed: false,
            reason: `Khoảng cách giữa các tin gửi quá ngắn (yêu cầu giãn cách tối thiểu ${config.minIntervalSec}s).`,
            waitSeconds,
            // F-3: expose retryAfterSeconds cho worker (OutboundProcessor.handleSendBroadcast
            // throw RateLimitError(retryAfterSeconds) → moveToDelayed đúng delay).
            retryAfterSeconds: waitSeconds,
          };
        }
      }
    }

    return { allowed: true };
  }

  /**
   * Ghi nhận đã gửi 1 tin qua kênh
   */
  recordSent(channelId: string): void {
    this.channelLastSendTime.set(channelId, Date.now());
  }

  /**
   * Helper kiểm tra giờ hiện tại (theo giờ VN GMT+7) có nằm trong khoảng từ `from` đến `to` hay không
   */
  private checkWorkHours(fromStr: string, toStr: string): boolean {
    const parseTimeToMinutes = (timeStr: string): number => {
      // timeStr example: '07:00 AM', '11:30 PM', '08:00', '23:30'
      const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (!match) return 0;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const modifier = match[3]?.toUpperCase();

      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;

      return hours * 60 + minutes;
    };

    // Lấy giờ hiện tại theo GMT+7 (Việt Nam)
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const vnTime = new Date(utc + 7 * 3600000);
    const currentMinutes = vnTime.getHours() * 60 + vnTime.getMinutes();

    const fromMinutes = parseTimeToMinutes(fromStr);
    const toMinutes = parseTimeToMinutes(toStr);

    if (fromMinutes <= toMinutes) {
      return currentMinutes >= fromMinutes && currentMinutes <= toMinutes;
    } else {
      // Xuyên đêm (vd: 22:00 -> 06:00)
      return currentMinutes >= fromMinutes || currentMinutes <= toMinutes;
    }
  }
}

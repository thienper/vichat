import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { SaveAntiBanConfigDto } from './dto/save-anti-ban-config.dto';
import { AntiBanConfig } from '@prisma/client';

export interface AntiBanCheckResult {
  allowed: boolean;
  reason?: string;
  /** Loại chặn: `interval` = chỉ cần đợi thêm vài giây (có thể sleep rồi gửi tiếp);
   *  `work_hours` / `daily_cap` = chặn cứng, không nên đợi. */
  kind?: 'interval' | 'work_hours' | 'daily_cap';
  /** Khoảng cách tối thiểu (giây) phải đợi trước khi được gửi tiếp — set khi
   *  checkCanSend bị deny vì lý do minInterval (chưa đủ thời gian từ tin trước).
   *  Worker dùng cho RateLimitError.retryAfterSeconds để moveToDelayed đúng delay. */
  waitSeconds?: number;
  /** Alias semantic của `waitSeconds` cho Bull worker: giá trị này được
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

  // In-memory: thời điểm sớm nhất kênh được gửi tin kế tiếp. Sau mỗi tin gửi đi, khoảng chờ
  // được bốc NGẪU NHIÊN trong [minIntervalSec, maxIntervalSec] để nhịp gửi trông tự nhiên.
  private readonly channelNextAllowedAt = new Map<string, number>();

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
          minIntervalSec: 20,
          maxIntervalSec: 40,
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
    // Khoảng giãn cách phải hợp lệ: tối đa >= tối thiểu (tính cả giá trị đã lưu khi chỉ sửa 1 đầu)
    const existing = await this.prisma.antiBanConfig.findUnique({ where: { tenantId } });
    const effectiveMin = dto.minIntervalSec ?? existing?.minIntervalSec ?? 20;
    const effectiveMax = dto.maxIntervalSec ?? existing?.maxIntervalSec ?? 40;
    if (effectiveMax < effectiveMin) {
      throw new BadRequestException(
        'Khoảng giãn cách không hợp lệ: giá trị "Đến" phải lớn hơn hoặc bằng giá trị "Từ".',
      );
    }

    const updated = await this.prisma.antiBanConfig.upsert({
      where: { tenantId },
      create: {
        tenantId,
        enabled: dto.enabled ?? true,
        workHoursEnabled: dto.workHoursEnabled ?? true,
        workHoursFrom: dto.workHoursFrom ?? '07:00 AM',
        workHoursTo: dto.workHoursTo ?? '11:30 PM',
        dailyCapOut: dto.dailyCapOut ?? 500,
        minIntervalSec: effectiveMin,
        maxIntervalSec: effectiveMax,
      },
      update: {
        ...(dto.enabled !== undefined && { enabled: dto.enabled }),
        ...(dto.workHoursEnabled !== undefined && { workHoursEnabled: dto.workHoursEnabled }),
        ...(dto.workHoursFrom !== undefined && { workHoursFrom: dto.workHoursFrom }),
        ...(dto.workHoursTo !== undefined && { workHoursTo: dto.workHoursTo }),
        ...(dto.dailyCapOut !== undefined && { dailyCapOut: dto.dailyCapOut }),
        ...(dto.minIntervalSec !== undefined && { minIntervalSec: dto.minIntervalSec }),
        ...(dto.maxIntervalSec !== undefined && { maxIntervalSec: dto.maxIntervalSec }),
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
          kind: 'work_hours',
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
        kind: 'daily_cap',
        reason: `Đã đạt giới hạn gửi tin tối đa trong ngày (${config.dailyCapOut} tin/ngày) theo cấu hình Anti-ban.`,
      };
    }

    // 3. Giãn cách ngẫu nhiên giữa 2 tin trên cùng một kênh
    if (channelId) {
      const nextAllowedAt = this.channelNextAllowedAt.get(channelId);
      const now = Date.now();
      if (nextAllowedAt && nextAllowedAt > now) {
        const waitSeconds = Math.ceil((nextAllowedAt - now) / 1000);
        return {
          allowed: false,
          kind: 'interval',
          reason: `Đang giãn cách ngẫu nhiên giữa các tin (${config.minIntervalSec}–${config.maxIntervalSec}s), cần đợi thêm ${waitSeconds}s.`,
          waitSeconds,
          // Expose retryAfterSeconds cho worker (OutboundProcessor.handleSendBroadcast
          // throw RateLimitError(retryAfterSeconds) → moveToDelayed đúng delay).
          retryAfterSeconds: waitSeconds,
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Ghi nhận đã gửi 1 tin qua kênh và bốc ngẫu nhiên khoảng chờ trước tin kế tiếp
   * trong [minIntervalSec, maxIntervalSec]. KHÔNG bao giờ throw — lỗi ở đây không được
   * làm hỏng/retry một tin đã gửi thành công.
   */
  async recordSent(tenantId: string, channelId: string): Promise<void> {
    let delaySec = 0;
    try {
      const config = await this.getConfig(tenantId);
      if (!config.enabled) return;
      delaySec = this.randomBetween(config.minIntervalSec, config.maxIntervalSec);
    } catch (err: any) {
      this.logger.warn(`recordSent không đọc được cấu hình anti-ban (tenant ${tenantId}): ${err?.message}`);
    }
    if (delaySec > 0) {
      this.channelNextAllowedAt.set(channelId, Date.now() + delaySec * 1000);
    }
  }

  /**
   * Dành cho các luồng chạy vòng lặp (follow-up, sinh nhật): đợi (sleep) tới khi kênh được
   * phép gửi tin kế tiếp. Trả về `allowed: false` khi bị chặn cứng (ngoài giờ / hết hạn mức ngày)
   * để vòng lặp dừng lại, không đợi vô ích.
   */
  async waitForSlot(tenantId: string, channelId: string): Promise<AntiBanCheckResult> {
    let check = await this.checkCanSend(tenantId, channelId);
    for (let i = 0; i < 10 && !check.allowed && check.kind === 'interval'; i++) {
      await this.sleep(Math.max(1, check.waitSeconds ?? 1) * 1000);
      check = await this.checkCanSend(tenantId, channelId);
    }
    return check;
  }

  /** Số nguyên ngẫu nhiên trong [min, max] (đảo đầu nếu max < min). */
  protected randomBetween(min: number, max: number): number {
    const lo = Math.max(0, Math.min(min, max));
    const hi = Math.max(min, max);
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  protected sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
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

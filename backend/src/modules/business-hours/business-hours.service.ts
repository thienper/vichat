import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { ActorScope } from '../staff/staff-scope';

export interface BusinessHoursDay {
  /** 0 = Chủ nhật ... 6 = Thứ 7 (giống Date.getDay()). */
  dayOfWeek: number;
  /** "HH:mm", 24h. */
  start: string;
  end: string;
}

export interface BusinessHoursConfig {
  /** false = không giới hạn giờ, luôn coi như đang trong giờ làm việc (hành vi mặc định trước đây). */
  enabled: boolean;
  /** IANA timezone name — quyết định "giờ hiện tại" theo múi giờ nào, không phải giờ server. */
  timezone: string;
  schedule: BusinessHoursDay[];
  /** Tin nhắn tự động gửi cho khách khi họ nhắn ngoài giờ. */
  autoReplyMessage: string;
}

const SETTING_KEY = 'business_hours';

const DEFAULT_CONFIG: BusinessHoursConfig = {
  enabled: false,
  timezone: 'Asia/Ho_Chi_Minh',
  schedule: [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, start: '08:00', end: '18:00' })),
  autoReplyMessage:
    'Cảm ơn bạn đã nhắn tin! Hiện đang ngoài giờ làm việc, chúng tôi sẽ phản hồi sớm nhất có thể trong giờ hành chính.',
};

/**
 * P2 (Ca làm việc / Giờ hành chính) — 1 khung giờ dùng chung cho toàn bộ nhân
 * viên trong 1 tenant (không phải lịch ca riêng từng người). Lưu trong bảng
 * TenantSetting sẵn có (key-value) thay vì thêm model mới.
 */
@Injectable()
export class BusinessHoursService {
  constructor(private readonly prisma: PrismaService) {}

  async getConfig(tenantId: string): Promise<BusinessHoursConfig> {
    const row = await this.prisma.tenantSetting.findUnique({
      where: { tenantId_key: { tenantId, key: SETTING_KEY } },
    });
    if (!row) return DEFAULT_CONFIG;
    try {
      const parsed = JSON.parse(row.value);
      return { ...DEFAULT_CONFIG, ...parsed };
    } catch {
      return DEFAULT_CONFIG;
    }
  }

  async updateConfig(
    tenantId: string,
    actor: ActorScope,
    patch: Partial<BusinessHoursConfig>,
  ): Promise<BusinessHoursConfig> {
    if (actor.role !== 'orgadmin') {
      throw new ForbiddenException('Chỉ Chủ doanh nghiệp mới cấu hình giờ hành chính');
    }
    const current = await this.getConfig(tenantId);
    const next: BusinessHoursConfig = {
      ...current,
      ...patch,
      schedule: patch.schedule ?? current.schedule,
    };

    await this.prisma.tenantSetting.upsert({
      where: { tenantId_key: { tenantId, key: SETTING_KEY } },
      update: { value: JSON.stringify(next) },
      create: { tenantId, key: SETTING_KEY, value: JSON.stringify(next) },
    });

    return next;
  }

  /**
   * `enabled: false` → luôn true (không giới hạn gì, giữ hành vi mặc định
   * trước khi có tính năng này).
   */
  isWithinBusinessHours(config: BusinessHoursConfig, now: Date = new Date()): boolean {
    if (!config.enabled) return true;

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: config.timezone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
    const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '0';
    const minuteStr = parts.find((p) => p.type === 'minute')?.value ?? '0';

    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayOfWeek = dayMap[weekdayStr] ?? 0;
    // Intl có thể trả "24" cho nửa đêm tùy locale/runtime ICU — chuẩn hóa về 0.
    const nowMinutes = (Number(hourStr) % 24) * 60 + Number(minuteStr);

    return config.schedule
      .filter((s) => s.dayOfWeek === dayOfWeek)
      .some((s) => {
        const [sh, sm] = s.start.split(':').map(Number);
        const [eh, em] = s.end.split(':').map(Number);
        const startMinutes = sh * 60 + sm;
        const endMinutes = eh * 60 + em;
        return nowMinutes >= startMinutes && nowMinutes < endMinutes;
      });
  }
}

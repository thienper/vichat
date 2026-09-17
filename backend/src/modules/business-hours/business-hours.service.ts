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

export interface HolidayRule {
  id?: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isAnnualRecurring?: boolean;
}

export interface CompensatoryWorkDay {
  id?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  start: string; // "08:00"
  end: string; // "18:00"
}

export interface BusinessHoursConfig {
  /** false = không giới hạn giờ, luôn coi như đang trong giờ làm việc (hành vi mặc định trước đây). */
  enabled: boolean;
  /** IANA timezone name — quyết định "giờ hiện tại" theo múi giờ nào, không phải giờ server. */
  timezone: string;
  schedule: BusinessHoursDay[];
  /** Danh sách ngày lễ, ngày nghỉ đặc biệt. */
  holidays?: HolidayRule[];
  /** Danh sách ngày đi làm bù (ví dụ rơi vào thứ Bảy / Chủ nhật). */
  compensatoryDays?: CompensatoryWorkDay[];
  /** Tin nhắn tự động gửi cho khách khi họ nhắn ngoài giờ. */
  autoReplyMessage: string;
}

const SETTING_KEY = 'business_hours';

const DEFAULT_CONFIG: BusinessHoursConfig = {
  enabled: false,
  timezone: 'Asia/Ho_Chi_Minh',
  schedule: [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, start: '08:00', end: '18:00' })),
  holidays: [],
  compensatoryDays: [],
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
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Chủ doanh nghiệp / Quản lý mới cấu hình giờ hành chính');
    }
    const current = await this.getConfig(tenantId);
    const next: BusinessHoursConfig = {
      ...current,
      ...patch,
      schedule: patch.schedule ?? current.schedule,
      holidays: patch.holidays ?? current.holidays ?? [],
      compensatoryDays: patch.compensatoryDays ?? current.compensatoryDays ?? [],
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
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
    const yearStr = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const monthStr = parts.find((p) => p.type === 'month')?.value ?? '01';
    const dayStr = parts.find((p) => p.type === 'day')?.value ?? '01';
    const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '0';
    const minuteStr = parts.find((p) => p.type === 'minute')?.value ?? '0';

    const currentDateStr = `${yearStr}-${monthStr}-${dayStr}`;
    const nowMinutes = (Number(hourStr) % 24) * 60 + Number(minuteStr);

    // 1. Kiểm tra Lịch làm bù (Compensatory Work Day) có độ ưu tiên cao nhất
    if (config.compensatoryDays && config.compensatoryDays.length > 0) {
      const compDay = config.compensatoryDays.find((c) => c.date === currentDateStr);
      if (compDay) {
        const [sh, sm] = compDay.start.split(':').map(Number);
        const [eh, em] = compDay.end.split(':').map(Number);
        const startMinutes = sh * 60 + sm;
        const endMinutes = eh * 60 + em;
        return nowMinutes >= startMinutes && nowMinutes < endMinutes;
      }
    }

    // 2. Kiểm tra Ngày nghỉ lễ / Ngày nghỉ đặc biệt (Holidays)
    if (config.holidays && config.holidays.length > 0) {
      const isHoliday = config.holidays.some((h) => {
        if (h.isAnnualRecurring) {
          const currentMMDD = `${monthStr}-${dayStr}`;
          const startMMDD = h.startDate.slice(5);
          const endMMDD = h.endDate.slice(5);
          return currentMMDD >= startMMDD && currentMMDD <= endMMDD;
        }
        return currentDateStr >= h.startDate && currentDateStr <= h.endDate;
      });
      if (isHoliday) {
        return false;
      }
    }

    // 3. Khung giờ làm việc tuần định kỳ
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayOfWeek = dayMap[weekdayStr] ?? 0;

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

import { BadRequestException } from '@nestjs/common';
import { PerformancePreset } from './dto/performance-query.dto';

/** Múi giờ Việt Nam (UTC+7, không có DST). */
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CUSTOM_RANGE_DAYS = 366;

export interface DateRange {
  /** Bao gồm */
  from: Date;
  /** Không bao gồm */
  to: Date;
}

/** 00:00 giờ VN của ngày chứa `date`, trả về dưới dạng Date (UTC instant). */
function startOfVnDay(date: Date): Date {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - VN_OFFSET_MS);
}

function parseVnDate(value: string, field: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new BadRequestException(`${field} phải có dạng YYYY-MM-DD`);
  }
  const [, y, m, d] = match;
  const utc = Date.UTC(Number(y), Number(m) - 1, Number(d));
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== Number(y) ||
    check.getUTCMonth() !== Number(m) - 1 ||
    check.getUTCDate() !== Number(d)
  ) {
    throw new BadRequestException(`${field} không hợp lệ`);
  }
  return new Date(utc - VN_OFFSET_MS);
}

/**
 * Quy đổi preset → khoảng thời gian [from, to) theo ngày giờ Việt Nam.
 * - today: hôm nay
 * - 7d:    7 ngày gần nhất (gồm hôm nay)
 * - month: từ mùng 1 tháng này đến hết hôm nay
 * - custom: startDate..endDate (gồm cả ngày endDate)
 */
export function resolveDateRange(
  preset: PerformancePreset = 'today',
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): DateRange {
  const todayStart = startOfVnDay(now);
  const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);

  switch (preset) {
    case 'today':
      return { from: todayStart, to: tomorrowStart };
    case '7d':
      return { from: new Date(todayStart.getTime() - 6 * DAY_MS), to: tomorrowStart };
    case 'month': {
      const shifted = new Date(now.getTime() + VN_OFFSET_MS);
      const monthStart = new Date(
        Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1) - VN_OFFSET_MS,
      );
      return { from: monthStart, to: tomorrowStart };
    }
    case 'custom': {
      if (!startDate || !endDate) {
        throw new BadRequestException('Cần startDate và endDate khi chọn khoảng thời gian tùy chọn');
      }
      const from = parseVnDate(startDate, 'startDate');
      const to = new Date(parseVnDate(endDate, 'endDate').getTime() + DAY_MS);
      if (to.getTime() <= from.getTime()) {
        throw new BadRequestException('endDate phải sau hoặc bằng startDate');
      }
      if ((to.getTime() - from.getTime()) / DAY_MS > MAX_CUSTOM_RANGE_DAYS) {
        throw new BadRequestException(`Khoảng thời gian tối đa ${MAX_CUSTOM_RANGE_DAYS} ngày`);
      }
      return { from, to };
    }
    default:
      throw new BadRequestException('preset không hợp lệ');
  }
}

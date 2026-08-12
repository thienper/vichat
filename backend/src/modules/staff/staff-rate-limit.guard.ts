import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory rate-limit guard dùng cho 2 endpoint public:
 *   GET  /api/v1/staff/activate-info?token=...
 *   POST /api/v1/staff/activate
 *
 * Token-based flow: client chưa login → không có userId → dùng IP làm key.
 *
 * Defaults:
 *   - 10 requests / IP / 60s (sliding window đơn giản)
 *
 * Lưu ý: in-memory → chỉ phù hợp single-instance. Nếu chạy multi-instance,
 * hãy chuyển sang Redis (vd. ioredis + token-bucket Lua script).
 */
@Injectable()
export class StaffRateLimitGuard implements CanActivate {
  private readonly logger = new Logger(StaffRateLimitGuard.name);
  private readonly windowMs = 60_000;
  private readonly maxRequests = 10;
  private buckets = new Map<string, Bucket>();

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${req.method}:${req.path}:${ip}`;

    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt < now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    bucket.count += 1;
    if (bucket.count > this.maxRequests) {
      this.logger.warn(
        `[StaffRateLimit] Blocked ${req.method} ${req.path} from ${ip} (count=${bucket.count})`,
      );
      throw new HttpException(
        'Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * HMAC sign/verify cho mọi URL trỏ về `/api/v1/inbox/media/*` (proxy Cloudflare R2).
 *
 * Tại sao cần: Endpoint media là @Public() (browser `<img>` không gửi Authorization
 * header — xem memory `inbox-media-endpoint-public`), nhưng URL phải có dạng
 * chống guess + chống replay. Đây là layer authorization thay thế JWT.
 *
 * Cấu trúc URL có dấu:
 *   /api/v1/inbox/media/<key>?exp=<unix_seconds>&sig=<hex_hmac>
 *
 * - `key`: R2 object key (vd `inbox/abc.png`, `telegram/avatar_123.jpg`).
 * - `exp`: thời điểm hết hạn (Unix seconds). Sau thời điểm này → 401.
 * - `sig`: HMAC-SHA256(secret, `${key}:${exp}`) hex 32 chars.
 *
 * Secret lấy từ env `MEDIA_SIGNING_KEY` (riêng biệt JWT_SECRET). Nếu thiếu →
 * throw fail-fast **trong constructor** (giống pattern JWT_SECRET batch 2026-08)
 * để app fail ngay khi boot thay vì race condition với OnModuleInit.
 */
@Injectable()
export class MediaSignService {
  private readonly logger = new Logger(MediaSignService.name);
  private readonly secret: Buffer;

  constructor(configService: ConfigService) {
    const raw = configService.get<string>('MEDIA_SIGNING_KEY');
    if (!raw || raw.length < 32) {
      throw new Error(
        'MEDIA_SIGNING_KEY is required (>=32 chars) but not set. Generate with `openssl rand -hex 32`.',
      );
    }
    this.secret = Buffer.from(raw, 'utf8');
    this.logger.log('✓ Media signing key loaded.');
  }

  /**
   * Sinh query string `?exp=<>&sig=<>` cho URL media.
   * Mặc định TTL 1 giờ — đủ cho browser cache hit + đủ ngắn để giảm rủi ro leak.
   */
  sign(key: string, ttlSeconds = 3600): string {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const sig = this.computeSig(key, exp);
    return `?exp=${exp}&sig=${sig}`;
  }

  /**
   * Wrap một URL đầy đủ thành URL đã ký (giữ nguyên path, chỉ thêm query).
   * Trả về URL gốc nếu không phải URL local proxy (vd URL CDN gốc của FB/Zalo).
   */
  signUrl(fullUrl: string, ttlSeconds?: number): string {
    // Chỉ ký URL đi qua proxy backend; URL ngoài (Graph, Zalo CDN) để nguyên.
    if (!fullUrl || !fullUrl.includes('/inbox/media/')) return fullUrl;
    const key = this.extractKey(fullUrl);
    if (!key) return fullUrl;
    return fullUrl + this.sign(key, ttlSeconds);
  }

  /**
   * Verify chữ ký + TTL. Dùng `crypto.timingSafeEqual` để chống timing attack.
   * Trả về false cho mọi input malformed (không throw).
   */
  verify(key: string, expRaw: unknown, sigRaw: unknown): boolean {
    if (typeof key !== 'string' || key.length === 0) return false;
    if (typeof expRaw !== 'string' && typeof expRaw !== 'number') return false;
    if (typeof sigRaw !== 'string' || sigRaw.length === 0) return false;

    const exp = Number(expRaw);
    if (!Number.isFinite(exp)) return false;
    if (exp < Math.floor(Date.now() / 1000)) return false;

    const expected = this.computeSig(key, exp);

    // timingSafeEqual yêu cầu cùng độ dài → check trước, fail nếu lệch
    if (expected.length !== sigRaw.length) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sigRaw, 'hex'));
    } catch {
      return false;
    }
  }

  private computeSig(key: string, exp: number): string {
    return crypto
      .createHmac('sha256', this.secret)
      .update(`${key}:${exp}`)
      .digest('hex')
      .slice(0, 32);
  }

  /**
   * Trích R2 key từ URL local proxy.
   * Input:  `https://viechat.vn/api/v1/inbox/media/inbox/abc.png?exp=...&sig=...`
   * Output: `inbox/abc.png`
   */
  private extractKey(url: string): string | null {
    const idx = url.indexOf('/inbox/media/');
    if (idx < 0) return null;
    const after = url.substring(idx + '/inbox/media/'.length);
    const q = after.indexOf('?');
    return q >= 0 ? after.substring(0, q) : after;
  }
}

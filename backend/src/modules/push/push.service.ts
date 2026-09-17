import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import * as crypto from 'crypto';
import dns from 'node:dns';
import { PrismaService } from '../../infra/prisma.service';
import { PushNotificationPayload, SubscribePushDto } from './push.dto';

// Ưu tiên IPv4 để tránh timeout kết nối Apple APNs
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore
}

/** TTL 15 ngày — push service giữ message tối đa 15 ngày nếu thiết bị offline */
const PAYLOADLESS_TTL = 1296000;

export interface PushSendSummary {
  total: number;
  sent: number;
  failed: number;
  removed: number;
}

@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private vapidConfigured = false;
  private publicKey = '';
  private privateKey = '';
  private vapidSubject = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit(): void {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY');
    const subject = this.configService.get<string>('VAPID_SUBJECT_MAIL') || 'mailto:admin@vichat.click';

    if (publicKey && privateKey) {
      try {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        this.publicKey = publicKey;
        this.privateKey = privateKey;
        this.vapidSubject = subject;
        this.vapidConfigured = true;
        this.logger.log('Web Push VAPID initialized successfully.');
      } catch (err) {
        this.logger.error('Failed to initialize Web Push VAPID details', err);
      }
    } else {
      this.logger.warn('VAPID keys not configured in environment variables. Web Push is disabled.');
    }
  }

  /**
   * Lấy VAPID Public Key để frontend dùng đăng ký subscription với browser
   */
  getPublicKey(): { publicKey: string; isConfigured: boolean } {
    return {
      publicKey: this.publicKey,
      isConfigured: this.vapidConfigured,
    };
  }

  /**
   * Lấy tất cả push endpoints của user (dùng cho diagnostic test push)
   */
  async getUserEndpoints(userId: string): Promise<string[]> {
    const subs = await this.prisma.pushSubscription.findMany({
      where: { userId },
      select: { endpoint: true },
    });
    return subs.map((s) => s.endpoint);
  }

  /**
   * Lưu hoặc cập nhật Subscription của thiết bị
   */
  async subscribe(
    userId: string,
    tenantId: string,
    dto: SubscribePushDto,
  ): Promise<{ success: boolean; id: string }> {
    const { endpoint, keys, userAgent } = dto;

    const subscription = await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        userId,
        tenantId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent: userAgent || null,
        lastSeenAt: new Date(),
      },
      update: {
        userId,
        tenantId,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent: userAgent || undefined,
        lastSeenAt: new Date(),
      },
    });

    this.logger.log(`Push subscription registered for user ${userId} on device [${userAgent || 'unknown'}]`);
    return { success: true, id: subscription.id };
  }

  /**
   * Hủy đăng ký subscription khi người dùng đăng xuất hoặc tắt thông báo
   */
  async unsubscribe(userId: string, endpoint: string): Promise<{ success: boolean }> {
    try {
      await this.prisma.pushSubscription.deleteMany({
        where: {
          endpoint,
          userId,
        },
      });
      this.logger.log(`Push subscription removed for user ${userId}`);
    } catch (err) {
      this.logger.warn(`Failed to delete push subscription: ${(err as Error).message}`);
    }
    return { success: true };
  }

  /**
   * Cập nhật heartbeat ping từ frontend mỗi 30s khi tab đang mở
   */
  async ping(userId: string, endpoint: string): Promise<{ success: boolean }> {
    try {
      await this.prisma.pushSubscription.updateMany({
        where: {
          endpoint,
          userId,
        },
        data: {
          lastSeenAt: new Date(),
        },
      });
    } catch (err) {
      this.logger.debug(`Heartbeat ping update error: ${(err as Error).message}`);
    }
    return { success: true };
  }

  /**
   * Gửi thông báo Web Push tới một người dùng cụ thể (tất cả thiết bị đã đăng ký)
   */
  async sendToUser(
    userId: string,
    payload: PushNotificationPayload,
    options?: { skipIfRecentActive?: boolean; activeThresholdSeconds?: number },
  ): Promise<PushSendSummary> {
    if (!this.vapidConfigured) {
      this.logger.debug('Skipping push notification: VAPID is not configured');
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (!subscriptions.length) {
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const summary: PushSendSummary = {
      total: subscriptions.length,
      sent: 0,
      failed: 0,
      removed: 0,
    };

    const thresholdSec = options?.activeThresholdSeconds ?? 30;
    const now = Date.now();

    const formattedPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/dashboard',
      convId: payload.convId,
      badgeCount: payload.badgeCount,
      icon: payload.icon || '/images/logo-vichat-Photoroom.png',
      tag: payload.tag || (payload.convId ? `conv-${payload.convId}` : 'vichat-notification'),
      data: payload.data || {},
      timestamp: now,
    });

    for (const sub of subscriptions) {
      // Kiểm tra nếu thiết bị vừa ping trong khoảng thresholdSec (đang mở tab chat) và bật skipIfRecentActive
      if (options?.skipIfRecentActive && sub.lastSeenAt) {
        const diffSeconds = (now - sub.lastSeenAt.getTime()) / 1000;
        if (diffSeconds <= thresholdSec) {
          this.logger.debug(`Skipping push for user ${userId} device because it was active ${diffSeconds.toFixed(1)}s ago`);
          continue;
        }
      }

      const pushSubConfig: webpush.PushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await webpush.sendNotification(pushSubConfig, formattedPayload, {
          urgency: 'high',
          TTL: 86400, // 24 hours
        });
        summary.sent++;
      } catch (err: unknown) {
        summary.failed++;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        this.logger.warn(`Push notification failed for endpoint [${sub.endpoint.slice(0, 30)}...]: ${statusCode || (err as Error).message}`);

        // 404 (Not Found) hoặc 410 (Gone) -> Người dùng đã gỡ app hoặc thu hồi quyền trên trình duyệt
        if (statusCode === 404 || statusCode === 410) {
          try {
            await this.prisma.pushSubscription.delete({
              where: { id: sub.id },
            });
            summary.removed++;
            this.logger.log(`Deleted expired push subscription ${sub.id} (status: ${statusCode})`);
          } catch (delErr) {
            this.logger.error(`Error deleting dead push subscription ${sub.id}: ${(delErr as Error).message}`);
          }
        }
      }
    }

    return summary;
  }

  /**
   * Gửi thông báo tới danh sách nhiều user ID
   */
  async sendToUsers(
    userIds: string[],
    payload: PushNotificationPayload,
    options?: { skipIfRecentActive?: boolean },
  ): Promise<PushSendSummary> {
    const totalSummary: PushSendSummary = { total: 0, sent: 0, failed: 0, removed: 0 };
    if (!userIds || !userIds.length) return totalSummary;

    const results = await Promise.all(
      userIds.map((uid) => this.sendToUser(uid, payload, options)),
    );

    for (const r of results) {
      totalSummary.total += r.total;
      totalSummary.sent += r.sent;
      totalSummary.failed += r.failed;
      totalSummary.removed += r.removed;
    }

    return totalSummary;
  }

  /**
   * Gửi thông báo tới toàn bộ nhân viên/quản lý trong tenant (hoặc loại trừ người gửi)
   */
  async sendToTenant(
    tenantId: string,
    payload: PushNotificationPayload,
    options?: { excludeUserId?: string; skipIfRecentActive?: boolean },
  ): Promise<PushSendSummary> {
    if (!this.vapidConfigured) {
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const whereClause: { tenantId: string; userId?: { not: string } } = { tenantId };
    if (options?.excludeUserId) {
      whereClause.userId = { not: options.excludeUserId };
    }

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: whereClause,
      select: { userId: true },
      distinct: ['userId'],
    });

    const userIds = subscriptions.map((s) => s.userId);
    return this.sendToUsers(userIds, payload, options);
  }

  // ══════════════════════════════════════════════════════════════════════
  // PAYLOADLESS PUSH — Tương thích iOS (giống cơ chế Zenbox)
  // Gửi push KHÔNG body (Content-Length: 0, TTL 15 ngày) → đáng tin hơn
  // trên Apple Push Service vì không cần mã hóa AES-128-GCM payload.
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Ký JWT VAPID (ES256) cho audience (origin của push endpoint).
   * Giống hệt cách Zenbox (BuildVapidJwt) — tạo JWT thủ công.
   */
  private buildVapidJwt(audience: string): string {
    const header = Buffer.from('{"typ":"JWT","alg":"ES256"}').toString('base64url');
    const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
    const payloadJson = JSON.stringify({
      aud: audience,
      exp,
      sub: this.vapidSubject || 'mailto:admin@vichat.click',
    });
    const payload = Buffer.from(payloadJson).toString('base64url');
    const signingInput = `${header}.${payload}`;

    // Ký bằng EC P-256 (ES256) — web-push đã có private key format
    const sign = crypto.createSign('SHA256');
    sign.update(signingInput);
    // Private key VAPID dưới dạng base64url → cần chuyển sang PEM hoặc JWK
    const privateKeyJwk = {
      kty: 'EC',
      crv: 'P-256',
      d: this.privateKey,
      // Lấy x, y từ public key (uncompressed point: 04 || x || y)
      x: Buffer.from(this.publicKey, 'base64url').subarray(1, 33).toString('base64url'),
      y: Buffer.from(this.publicKey, 'base64url').subarray(33, 65).toString('base64url'),
    };
    const keyObject = crypto.createPrivateKey({ key: privateKeyJwk, format: 'jwk' });
    const sig = crypto.sign('SHA256', Buffer.from(signingInput), {
      key: keyObject,
      dsaEncoding: 'ieee-p1363',
    });
    return `${signingInput}.${sig.toString('base64url')}`;
  }

  /**
   * Gửi 1 push KHÔNG payload tới endpoint (chỉ đánh thức Service Worker).
   * Tự tạo raw HTTP giống hệt Zenbox (SendPayloadless) — KHÔNG dùng web-push library.
   *
   * Zenbox gửi:
   *   POST <endpoint>
   *   Authorization: vapid t=<jwt>, k=<publicKey>
   *   TTL: 2419200
   *   Urgency: high
   *   Content-Length: 0
   *
   * Trả về: 0 = OK, 1 = endpoint chết (404/410 → nên xoá sub), 2 = lỗi khác.
   */
  async sendPayloadlessToEndpoint(endpoint: string): Promise<number> {
    if (!this.vapidConfigured) return 2;
    try {
      const uri = new URL(endpoint);
      const audience = `${uri.protocol}//${uri.host}`;
      
      let authHeader: string;
      try {
        const vapidHeaders = webpush.getVapidHeaders(
          audience,
          this.vapidSubject || 'mailto:admin@vichat.click',
          this.publicKey,
          this.privateKey,
          'aes128gcm',
        );
        authHeader = vapidHeaders.Authorization;
      } catch {
        const jwt = this.buildVapidJwt(audience);
        authHeader = `vapid t=${jwt}, k=${this.publicKey}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'TTL': String(PAYLOADLESS_TTL),
          'Urgency': 'high',
          'Content-Length': '0',
        },
        body: null,
        signal: AbortSignal.timeout(8000),
      });

      const code = response.status;
      if (code === 404 || code === 410) return 1;
      if (code >= 200 && code < 300) return 0;
      this.logger.warn(`Payloadless push [${uri.host}] → HTTP ${code}`);
      return 2;
    } catch (err: unknown) {
      const errMsg = (err as any)?.cause?.message || (err as Error).message;
      this.logger.warn(`Payloadless push failed [${endpoint.slice(0, 40)}...]: ${errMsg}`);
      return 2;
    }
  }

  /**
   * CHẨN ĐOÁN: Gửi payloadless push và trả HTTP status code THẬT từ push service.
   * Giống Zenbox SendPayloadlessDiag — dùng để debug iOS push.
   * Trả về: { httpCode, error }
   */
  async sendPayloadlessDiag(endpoint: string): Promise<{ httpCode: number; error?: string }> {
    if (!this.vapidConfigured) return { httpCode: 0, error: 'VAPID chưa được cấu hình' };
    try {
      const uri = new URL(endpoint);
      const audience = `${uri.protocol}//${uri.host}`;

      let authHeader: string;
      try {
        const vapidHeaders = webpush.getVapidHeaders(
          audience,
          this.vapidSubject || 'mailto:admin@vichat.click',
          this.publicKey,
          this.privateKey,
          'aes128gcm',
        );
        authHeader = vapidHeaders.Authorization;
      } catch {
        const jwt = this.buildVapidJwt(audience);
        authHeader = `vapid t=${jwt}, k=${this.publicKey}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'TTL': String(PAYLOADLESS_TTL),
          'Urgency': 'high',
          'Content-Length': '0',
        },
        body: null,
        signal: AbortSignal.timeout(8000),
      });

      const code = response.status;
      if (code < 200 || code >= 300) {
        const text = await response.text().catch(() => '');
        this.logger.warn(`Payloadless DIAG [${uri.host}] → HTTP ${code} ${text}`);
        return { httpCode: code, error: text ? text.slice(0, 100) : `HTTP ${code}` };
      }
      return { httpCode: code };
    } catch (err: unknown) {
      const errMsg = (err as any)?.cause?.message || (err as Error).message;
      this.logger.warn(`Payloadless DIAG failed [${endpoint.slice(0, 30)}...]: ${errMsg}`);
      return { httpCode: 0, error: errMsg };
    }
  }

  /**
   * Gửi payloadless push tới TẤT CẢ thiết bị đã đăng ký của user.
   * Dùng cho production notifications (tin nhắn thật từ khách hàng).
   */
  async sendPayloadlessToUser(userId: string): Promise<PushSendSummary> {
    if (!this.vapidConfigured) {
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (!subscriptions.length) {
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const summary: PushSendSummary = {
      total: subscriptions.length,
      sent: 0,
      failed: 0,
      removed: 0,
    };

    const deadIds: string[] = [];

    // Gửi SONG SONG tới tất cả thiết bị
    await Promise.all(
      subscriptions.map(async (sub) => {
        const result = await this.sendPayloadlessToEndpoint(sub.endpoint);
        if (result === 0) {
          summary.sent++;
        } else if (result === 1) {
          deadIds.push(sub.id);
          summary.removed++;
        } else {
          summary.failed++;
        }
      }),
    );

    // Dọn endpoint chết
    if (deadIds.length > 0) {
      await this.prisma.pushSubscription.deleteMany({
        where: { id: { in: deadIds } },
      });
      this.logger.log(`Deleted ${deadIds.length} dead push subscriptions`);
    }

    return summary;
  }

  /**
   * Gửi payloadless push tới toàn bộ nhân viên trong tenant.
   */
  async sendPayloadlessToTenant(
    tenantId: string,
    options?: { excludeUserId?: string },
  ): Promise<PushSendSummary> {
    if (!this.vapidConfigured) {
      return { total: 0, sent: 0, failed: 0, removed: 0 };
    }

    const whereClause: { tenantId: string; userId?: { not: string } } = { tenantId };
    if (options?.excludeUserId) {
      whereClause.userId = { not: options.excludeUserId };
    }

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: whereClause,
      select: { userId: true },
      distinct: ['userId'],
    });

    const totalSummary: PushSendSummary = { total: 0, sent: 0, failed: 0, removed: 0 };
    const results = await Promise.all(
      subscriptions.map((s) => this.sendPayloadlessToUser(s.userId)),
    );
    for (const r of results) {
      totalSummary.total += r.total;
      totalSummary.sent += r.sent;
      totalSummary.failed += r.failed;
      totalSummary.removed += r.removed;
    }
    return totalSummary;
  }

  // ══════════════════════════════════════════════════════════════════════
  // UNREAD SUMMARY — Endpoint cho SW fetch khi nhận payloadless push.
  // Xác thực qua hash(endpoint) thay vì JWT (SW không có JWT token).
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Tìm user bằng push endpoint (dùng để xác thực SW fetch requests).
   * Trả về userId + tenantId nếu endpoint hợp lệ, null nếu không tìm thấy.
   */
  async findUserByEndpoint(endpoint: string): Promise<{ userId: string; tenantId: string } | null> {
    const sub = await this.prisma.pushSubscription.findUnique({
      where: { endpoint },
      select: { userId: true, tenantId: true },
    });
    return sub;
  }

  /**
   * Lấy tóm tắt tin chưa đọc cho user — SW gọi sau khi nhận payloadless push.
   * Trả về: { total, latest: { title, body, convId } }
   */
  async getUnreadSummary(
    userId: string,
    tenantId: string,
  ): Promise<{ total: number; latest: { title: string; body: string; convId: string } | null }> {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        tenantId,
        unreadCount: { gt: 0 },
        isDeleted: false,
      },
      orderBy: { lastMessageAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        platform: true,
        lastMessageText: true,
        unreadCount: true,
        customer: {
          select: { name: true },
        },
      },
    });

    const total = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

    if (conversations.length === 0) {
      return { total: 0, latest: null };
    }

    const newest = conversations[0];
    const platform = (newest.platform || '').toUpperCase();
    const displayName = newest.title || newest.customer?.name || 'Khách hàng';
    const title = platform
      ? `${displayName} (${platform})`
      : displayName;
    const body = newest.lastMessageText || 'Đã gửi một tin nhắn';

    return {
      total,
      latest: {
        title,
        body: conversations.length > 1
          ? `${body}\n+${conversations.length - 1} hội thoại khác chưa đọc`
          : body,
        convId: newest.id,
      },
    };
  }

  /**
   * Tạo token xác thực cho SW dựa trên endpoint (hash SHA-256 truncated).
   * SW gửi kèm token này khi fetch /push/unread-summary.
   */
  generateEndpointToken(endpoint: string): string {
    const secret = this.privateKey || 'vichat-push-secret';
    return crypto
      .createHmac('sha256', secret)
      .update(endpoint)
      .digest('hex')
      .slice(0, 32);
  }

  /**
   * Xác thực token từ SW request.
   */
  validateEndpointToken(endpoint: string, token: string): boolean {
    const expected = this.generateEndpointToken(endpoint);
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(token, 'hex'),
    );
  }
}

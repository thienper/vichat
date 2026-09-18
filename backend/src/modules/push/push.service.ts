import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { PrismaService } from '../../infra/prisma.service';
import { PushNotificationPayload, SubscribePushDto } from './push.dto';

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

    // Gửi push song song tới tất cả thiết bị (tránh chờ tuần tự gây chậm 15-20s)
    const sendPromises = subscriptions.map(async (sub) => {
      // Kiểm tra nếu thiết bị vừa ping trong khoảng thresholdSec (đang mở tab chat) và bật skipIfRecentActive
      if (options?.skipIfRecentActive && sub.lastSeenAt) {
        const diffSeconds = (now - sub.lastSeenAt.getTime()) / 1000;
        if (diffSeconds <= thresholdSec) {
          this.logger.debug(`Skipping push for user ${userId} device because it was active ${diffSeconds.toFixed(1)}s ago`);
          return 'skipped' as const;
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
        // Timeout 5 giây: tránh endpoint không reachable (máy TQ không có GMS) block cả flow
        const sendPromise = webpush.sendNotification(pushSubConfig, formattedPayload, {
          urgency: 'high',
          TTL: 86400, // 24 hours
          timeout: 5000, // 5 giây timeout cho mỗi thiết bị
        });

        await sendPromise;
        return 'sent' as const;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        this.logger.warn(`Push notification failed for endpoint [${sub.endpoint.slice(0, 30)}...]: ${statusCode || (err as Error).message}`);

        // 404 (Not Found) hoặc 410 (Gone) -> Người dùng đã gỡ app hoặc thu hồi quyền trên trình duyệt
        if (statusCode === 404 || statusCode === 410) {
          try {
            await this.prisma.pushSubscription.delete({
              where: { id: sub.id },
            });
            this.logger.log(`Deleted expired push subscription ${sub.id} (status: ${statusCode})`);
            return 'removed' as const;
          } catch (delErr) {
            this.logger.error(`Error deleting dead push subscription ${sub.id}: ${(delErr as Error).message}`);
          }
        }
        return 'failed' as const;
      }
    });

    const results = await Promise.allSettled(sendPromises);
    for (const result of results) {
      const value = result.status === 'fulfilled' ? result.value : 'failed';
      if (value === 'sent') summary.sent++;
      else if (value === 'removed') { summary.failed++; summary.removed++; }
      else if (value === 'failed') summary.failed++;
      // 'skipped' không đếm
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
}


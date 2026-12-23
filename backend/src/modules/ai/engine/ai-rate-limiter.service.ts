import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: string;
  retryAfterSeconds?: number;
  /** Lý do chặn: 'cooldown' là tạm thời (nên hoãn xử lý), các loại còn lại là hạn mức cứng. */
  kind?: 'cooldown' | 'channel_hourly' | 'tenant_daily';
}

export interface RateLimitConfig {
  aiCooldownSeconds?: number;
  aiMaxPerHourPerChannel?: number;
  aiMaxPerDayPerTenant?: number;
}

/**
 * AI Rate Limiter & Anti-Spam Protection Service
 * Protects connected Zalo, Facebook, and Telegram channels against bans due to message flooding.
 * Uses Redis when REDIS_URL is available (persists across restarts & multi-instance),
 * with automatic fallback to in-memory Map buckets.
 */
@Injectable()
export class AiRateLimiterService implements OnModuleDestroy {
  private readonly logger = new Logger(AiRateLimiterService.name);
  private redis: Redis | null = null;
  private redisReady = false;
  private readonly cleanupTimer: NodeJS.Timeout;

  // In-memory fallback buckets
  private readonly convCooldowns = new Map<string, number>();
  private readonly channelHourly = new Map<string, { count: number; resetAt: number }>();
  private readonly tenantDaily = new Map<string, { count: number; resetAt: number }>();

  constructor() {
    this.initRedis();
    // Periodic garbage collection every 10 minutes (unref so Jest/shutdown doesn't hang)
    this.cleanupTimer = setInterval(() => this.cleanup(), 10 * 60 * 1000);
    if (typeof this.cleanupTimer.unref === 'function') {
      this.cleanupTimer.unref();
    }
  }

  private initRedis(): void {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl || process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) {
      return;
    }

    try {
      this.redis = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2000,
      });

      this.redis.on('ready', () => {
        this.redisReady = true;
        this.logger.log('[Anti-Spam] AiRateLimiterService connected to Redis.');
      });

      this.redis.on('error', () => {
        this.redisReady = false;
      });

      this.redis.on('close', () => {
        this.redisReady = false;
      });

      this.redis.connect().catch(() => {
        this.redisReady = false;
      });
    } catch {
      this.redis = null;
      this.redisReady = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.cleanupTimer);
    if (this.redis) {
      await this.redis.quit().catch(() => undefined);
      this.redis = null;
      this.redisReady = false;
    }
  }

  /**
   * Async Redis-backed check (falls back seamlessly to in-memory `canReply`).
   */
  async canReplyAsync(
    tenantId: string,
    channelId: string | undefined,
    conversationId: string,
    config?: RateLimitConfig,
  ): Promise<RateLimitCheckResult> {
    if (!this.redis || !this.redisReady) {
      return this.canReply(tenantId, channelId, conversationId, config);
    }

    const maxPerHour = config?.aiMaxPerHourPerChannel ?? 30;
    const maxPerDay = config?.aiMaxPerDayPerTenant ?? 200;

    try {
      const convKey = `vichat:ai:rl:conv:${conversationId}`;
      const convTtl = await this.redis.ttl(convKey);
      if (convTtl > 0) {
        this.logger.warn(
          `[Anti-Spam][Redis] Conversation ${conversationId} in cooldown (${convTtl}s remaining).`,
        );
        return {
          allowed: false,
          kind: 'cooldown',
          reason: `Cuộc hội thoại đang trong thời gian chờ giãn cách (${convTtl}s)`,
          retryAfterSeconds: convTtl,
        };
      }

      if (channelId) {
        const chanKey = `vichat:ai:rl:chan:${channelId}`;
        const [chanRaw, chanTtl] = await Promise.all([
          this.redis.get(chanKey),
          this.redis.ttl(chanKey),
        ]);
        const chanCount = chanRaw ? parseInt(chanRaw, 10) : 0;
        if (chanCount >= maxPerHour) {
          return {
            allowed: false,
            reason: `Kênh đã đạt giới hạn an toàn ${maxPerHour} tin AI/giờ. Tạm dừng để chống khóa tài khoản.`,
            retryAfterSeconds: Math.max(1, chanTtl),
          };
        }
      }

      const tenantKey = `vichat:ai:rl:tenant:${tenantId}`;
      const [tenantRaw, tenantTtl] = await Promise.all([
        this.redis.get(tenantKey),
        this.redis.ttl(tenantKey),
      ]);
      const tenantCount = tenantRaw ? parseInt(tenantRaw, 10) : 0;
      if (tenantCount >= maxPerDay) {
        return {
          allowed: false,
          reason: `Đã đạt hạn mức tối đa ${maxPerDay} tin nhắn AI tự động trong ngày.`,
          retryAfterSeconds: Math.max(1, tenantTtl),
        };
      }

      return { allowed: true };
    } catch {
      return this.canReply(tenantId, channelId, conversationId, config);
    }
  }

  /**
   * Async Redis-backed recording (also updates in-memory mirror as fallback).
   */
  async recordReplyAsync(
    tenantId: string,
    channelId: string | undefined,
    conversationId: string,
    cooldownSeconds = 30,
  ): Promise<void> {
    this.recordReply(tenantId, channelId, conversationId);

    if (!this.redis || !this.redisReady) return;

    try {
      const convKey = `vichat:ai:rl:conv:${conversationId}`;
      await this.redis.set(convKey, '1', 'EX', Math.max(1, cooldownSeconds));

      if (channelId) {
        const chanKey = `vichat:ai:rl:chan:${channelId}`;
        const chanCount = await this.redis.incr(chanKey);
        if (chanCount === 1) {
          await this.redis.expire(chanKey, 3600);
        }
      }

      const tenantKey = `vichat:ai:rl:tenant:${tenantId}`;
      const tenantCount = await this.redis.incr(tenantKey);
      if (tenantCount === 1) {
        await this.redis.expire(tenantKey, 86400);
      }
    } catch {
      // In-memory bucket already recorded above
    }
  }

  /**
   * Check if AI is allowed to reply to a message
   */
  canReply(
    tenantId: string,
    channelId: string | undefined,
    conversationId: string,
    config?: RateLimitConfig,
  ): RateLimitCheckResult {
    const now = Date.now();
    const cooldownSec = config?.aiCooldownSeconds ?? 30;
    const maxPerHour = config?.aiMaxPerHourPerChannel ?? 30;
    const maxPerDay = config?.aiMaxPerDayPerTenant ?? 200;

    // 1. Layer 1: Conversation Cooldown
    const lastReplyAt = this.convCooldowns.get(conversationId);
    if (lastReplyAt) {
      const elapsedSec = (now - lastReplyAt) / 1000;
      if (elapsedSec < cooldownSec) {
        const remaining = Math.ceil(cooldownSec - elapsedSec);
        this.logger.warn(
          `[Anti-Spam] Conversation ${conversationId} in cooldown (${remaining}s remaining). Skipping AI auto-reply.`,
        );
        return {
          allowed: false,
          kind: 'cooldown',
          reason: `Cuộc hội thoại đang trong thời gian chờ giãn cách (${remaining}s)`,
          retryAfterSeconds: remaining,
        };
      }
    }

    // 2. Layer 2: Channel Hourly Limit (anti-ban for Zalo/FB account)
    if (channelId) {
      const channelBucket = this.channelHourly.get(channelId);
      if (channelBucket) {
        if (now < channelBucket.resetAt) {
          if (channelBucket.count >= maxPerHour) {
            const remainingMins = Math.ceil((channelBucket.resetAt - now) / 60000);
            this.logger.warn(
              `[Anti-Spam] Channel ${channelId} exceeded hourly cap (${channelBucket.count}/${maxPerHour}). Reset in ${remainingMins}m.`,
            );
            return {
              allowed: false,
              reason: `Kênh đã đạt giới hạn an toàn ${maxPerHour} tin AI/giờ. Tạm dừng để chống khóa tài khoản.`,
              retryAfterSeconds: Math.ceil((channelBucket.resetAt - now) / 1000),
            };
          }
        }
      }
    }

    // 3. Layer 3: Tenant Daily Cap
    const tenantBucket = this.tenantDaily.get(tenantId);
    if (tenantBucket) {
      if (now < tenantBucket.resetAt) {
        if (tenantBucket.count >= maxPerDay) {
          this.logger.warn(
            `[Anti-Spam] Tenant ${tenantId} reached daily AI cap (${tenantBucket.count}/${maxPerDay}).`,
          );
          return {
            allowed: false,
            reason: `Đã đạt hạn mức tối đa ${maxPerDay} tin nhắn AI tự động trong ngày.`,
            retryAfterSeconds: Math.ceil((tenantBucket.resetAt - now) / 1000),
          };
        }
      }
    }

    return { allowed: true };
  }

  /**
   * Record that an AI auto-reply was successfully dispatched
   */
  recordReply(tenantId: string, channelId: string | undefined, conversationId: string): void {
    const now = Date.now();

    // 1. Update conversation cooldown
    this.convCooldowns.set(conversationId, now);

    // 2. Update channel hourly bucket
    if (channelId) {
      const channelBucket = this.channelHourly.get(channelId);
      if (!channelBucket || now >= channelBucket.resetAt) {
        this.channelHourly.set(channelId, {
          count: 1,
          resetAt: now + 60 * 60 * 1000, // 1 hour
        });
      } else {
        channelBucket.count += 1;
      }
    }

    // 3. Update tenant daily bucket
    const tenantBucket = this.tenantDaily.get(tenantId);
    if (!tenantBucket || now >= tenantBucket.resetAt) {
      this.tenantDaily.set(tenantId, {
        count: 1,
        resetAt: now + 24 * 60 * 60 * 1000, // 24 hours
      });
    } else {
      tenantBucket.count += 1;
    }
  }

  /**
   * Cleanup stale records older than 24h
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [convId, timestamp] of this.convCooldowns.entries()) {
      if (now - timestamp > 2 * 60 * 1000) {
        this.convCooldowns.delete(convId);
      }
    }
    for (const [channelId, bucket] of this.channelHourly.entries()) {
      if (now >= bucket.resetAt) {
        this.channelHourly.delete(channelId);
      }
    }
    for (const [tenantId, bucket] of this.tenantDaily.entries()) {
      if (now >= bucket.resetAt) {
        this.tenantDaily.delete(tenantId);
      }
    }
  }
}

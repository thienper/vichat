import { Injectable, Logger } from '@nestjs/common';

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: string;
  retryAfterSeconds?: number;
}

export interface RateLimitConfig {
  aiCooldownSeconds?: number;
  aiMaxPerHourPerChannel?: number;
  aiMaxPerDayPerTenant?: number;
}

/**
 * AI Rate Limiter & Anti-Spam Protection Service
 * Protects connected Zalo, Facebook, and Telegram channels against bans due to message flooding.
 */
@Injectable()
export class AiRateLimiterService {
  private readonly logger = new Logger(AiRateLimiterService.name);

  // In-memory buckets
  // convId -> timestamp of last AI message sent
  private readonly convCooldowns = new Map<string, number>();

  // channelId -> { count: number, resetAt: number } (1 hour window)
  private readonly channelHourly = new Map<string, { count: number; resetAt: number }>();

  // tenantId -> { count: number, resetAt: number } (24 hours window)
  private readonly tenantDaily = new Map<string, { count: number; resetAt: number }>();

  constructor() {
    // Periodic garbage collection every 10 minutes to prevent memory leak
    setInterval(() => this.cleanup(), 10 * 60 * 1000);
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

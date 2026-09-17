import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Daily job that physically removes RefreshToken rows that are no longer
 * meaningful (already revoked, or past their absolute expiry). The user-facing
 * "active sessions" screen intentionally hides expired/revoked rows, but
 * without this sweep the table would grow unbounded.
 *
 * Runs at 03:00 Asia/Ho_Chi_Minh — outside business hours, low DB contention.
 */
@Injectable()
export class RefreshTokenCleanupCron {
  private readonly logger = new Logger(RefreshTokenCleanupCron.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 3 * * *', {
    name: 'refresh-token-cleanup',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  async purgeExpiredRefreshTokens(): Promise<void> {
    try {
      const result = await this.prisma.refreshToken.deleteMany({
        where: {
          OR: [
            { revokedAt: { not: null } },
            { expiresAt: { lte: new Date() } },
          ],
        },
      });
      if (result.count > 0) {
        this.logger.log(
          `Purged ${result.count} expired/revoked refresh token rows`,
        );
      }
    } catch (err: any) {
      this.logger.error(
        `Refresh-token cleanup failed: ${err?.message}`,
        err?.stack,
      );
    }
  }
}

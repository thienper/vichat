import { Module } from '@nestjs/common';
import { RateLimitController } from './rate-limit.controller';
import { RateLimitService } from './rate-limit.service';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Quản lý Anti-ban, Rate limit, Khung giờ gửi tin an toàn
 */
@Module({
  controllers: [RateLimitController],
  providers: [RateLimitService, PrismaService],
  exports: [RateLimitService],
})
export class RateLimitModule {}

import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { RateLimitService, AntiBanStatsResponse } from './rate-limit.service';
import { SaveAntiBanConfigDto } from './dto/save-anti-ban-config.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { AntiBanConfig } from '@prisma/client';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('anti-ban')
@RequireFeature('antiban')
export class RateLimitController {
  constructor(private readonly rateLimitService: RateLimitService) {}

  /**
   * Lấy cấu hình anti-ban của tenant
   */
  @Get('config')
  getConfig(@CurrentUser('tenantId') tenantId: string): Promise<AntiBanConfig> {
    return this.rateLimitService.getConfig(tenantId);
  }

  /**
   * Cập nhật / lưu cấu hình anti-ban
   */
  @Post('config')
  @HttpCode(HttpStatus.OK)
  saveConfig(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: SaveAntiBanConfigDto,
  ): Promise<AntiBanConfig> {
    return this.rateLimitService.saveConfig(tenantId, dto);
  }

  /**
   * Thống kê gửi tin hôm nay & hạn mức an toàn
   */
  @Get('stats')
  getStats(@CurrentUser('tenantId') tenantId: string): Promise<AntiBanStatsResponse> {
    return this.rateLimitService.getStats(tenantId);
  }
}

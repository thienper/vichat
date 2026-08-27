import { Controller, Get, Post, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { Public } from '../../../shared/decorators/public.decorator';
import { AdminBannerService } from './admin-banner.service';

@Controller('banners')
export class BannerClientController {
  constructor(private readonly bannerService: AdminBannerService) {}

  @Public()
  @Get('active')
  async getActiveBanners(
    @Query('position') position?: string,
    @Query('tenantId') tenantId?: string,
    @Query('package') packageName?: string,
    @Query('pathname') pathname?: string,
  ) {
    return this.bannerService.getActiveBanners(
      position || 'top_header',
      tenantId,
      packageName,
      pathname,
    );
  }

  @Public()
  @Post(':id/impression')
  @HttpCode(HttpStatus.OK)
  async recordImpression(@Param('id') id: string) {
    await this.bannerService.recordImpression(id);
    return { success: true };
  }

  @Public()
  @Post(':id/click')
  @HttpCode(HttpStatus.OK)
  async recordClick(@Param('id') id: string) {
    await this.bannerService.recordClick(id);
    return { success: true };
  }
}

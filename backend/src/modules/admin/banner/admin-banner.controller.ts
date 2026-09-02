import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminBannerService } from './admin-banner.service';
import { CreateBannerDto, UpdateBannerDto } from './dto/create-banner.dto';

@Controller('admin/banners')
@UseGuards(SuperAdminGuard)
export class AdminBannerController {
  constructor(private readonly bannerService: AdminBannerService) {}

  @Get()
  async listBanners(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('position') position?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.bannerService.listBanners(
      resolvePage(page),
      resolveLimit(limit, 20),
      position,
      isActive !== undefined ? isActive === 'true' : undefined,
    );
  }

  @Get('stats')
  async getBannerStats() {
    return this.bannerService.getBannerStats();
  }

  @Get(':id')
  async getBanner(@Param('id') id: string) {
    return this.bannerService.getBanner(id);
  }

  @Post()
  async createBanner(
    @Body() dto: CreateBannerDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.bannerService.createBanner(dto, adminId, adminEmail);
  }

  @Patch(':id')
  async updateBanner(
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.bannerService.updateBanner(id, dto, adminId, adminEmail);
  }

  @Patch(':id/toggle')
  async toggleBanner(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.bannerService.toggleBanner(id, adminId, adminEmail);
  }

  @Delete(':id')
  async deleteBanner(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.bannerService.deleteBanner(id, adminId, adminEmail);
  }

}

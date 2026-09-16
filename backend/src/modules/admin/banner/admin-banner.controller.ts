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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminBannerService } from './admin-banner.service';
import { CreateBannerDto, UpdateBannerDto } from './dto/create-banner.dto';

interface UploadedBannerFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size?: number;
}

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

  /**
   * POST /api/v1/admin/banners/upload
   * Tải ảnh banner lên Cloudflare R2
   */
  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
        files: 1,
      },
      fileFilter: (_req, file, cb) => {
        const allowed = /^image\/(jpeg|jpg|png|gif|webp)$/.test(file.mimetype);
        if (!allowed) {
          return cb(
            new BadRequestException(
              'Chỉ chấp nhận các file ảnh có định dạng JPG, PNG, GIF, WebP (Tối đa 10MB)',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadBannerImage(
    @UploadedFile() file: UploadedBannerFile,
  ): Promise<{ url: string; key: string }> {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file ảnh để tải lên');
    }
    return this.bannerService.uploadBannerImage(
      file.buffer,
      file.originalname,
      file.mimetype,
    );
  }

  /**
   * POST /api/v1/admin/banners/upload/delete
   * Xóa ảnh banner khỏi Cloudflare R2
   */
  @Post('upload/delete')
  @HttpCode(HttpStatus.OK)
  async deleteBannerImage(
    @Body('keyOrUrl') keyOrUrl: string,
  ): Promise<{ success: boolean; key: string }> {
    if (!keyOrUrl) {
      throw new BadRequestException('Vui lòng cung cấp URL hoặc key của ảnh cần xóa');
    }
    return this.bannerService.deleteBannerImage(keyOrUrl);
  }
}

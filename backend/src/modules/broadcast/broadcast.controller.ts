import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { BroadcastService, CampaignWithStats } from './broadcast.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { EstimateAudienceDto } from './dto/estimate-audience.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { BroadcastCampaign } from '@prisma/client';
import { PackageFeatureGuard } from '../package-features/guards/package-feature.guard';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('broadcast')
@UseGuards(PackageFeatureGuard)
@RequireFeature('broadcast')
export class BroadcastController {
  constructor(private readonly broadcastService: BroadcastService) {}

  /**
   * Ước tính số lượng khách hàng mục tiêu
   */
  @Post('estimate-audience')
  @HttpCode(HttpStatus.OK)
  estimateAudience(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: EstimateAudienceDto,
  ) {
    return this.broadcastService.estimateAudience(tenantId, dto);
  }

  /**
   * Tạo chiến dịch gửi tin hàng loạt mới
   */
  @Post('campaigns')
  @HttpCode(HttpStatus.CREATED)
  createCampaign(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateCampaignDto,
  ): Promise<BroadcastCampaign> {
    return this.broadcastService.createCampaign(tenantId, userId, dto);
  }

  /**
   * Lấy danh sách chiến dịch
   */
  @Get('campaigns')
  getCampaigns(@CurrentUser('tenantId') tenantId: string): Promise<CampaignWithStats[]> {
    return this.broadcastService.getCampaigns(tenantId);
  }

  /**
   * Lấy chi tiết chiến dịch
   */
  @Get('campaigns/:id')
  getCampaignById(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<BroadcastCampaign> {
    return this.broadcastService.getCampaignById(tenantId, id);
  }

  /**
   * Cập nhật chiến dịch
   */
  @Patch('campaigns/:id')
  updateCampaign(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDto,
  ): Promise<BroadcastCampaign> {
    return this.broadcastService.updateCampaign(tenantId, id, dto);
  }

  /**
   * Lên lịch gửi chiến dịch
   */
  @Post('campaigns/:id/schedule')
  @HttpCode(HttpStatus.OK)
  scheduleCampaign(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<BroadcastCampaign> {
    return this.broadcastService.scheduleCampaign(tenantId, id);
  }

  /**
   * Hủy chiến dịch
   */
  @Post('campaigns/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelCampaign(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<BroadcastCampaign> {
    return this.broadcastService.cancelCampaign(tenantId, id);
  }

  /**
   * Xóa chiến dịch
   */
  @Delete('campaigns/:id')
  deleteCampaign(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<{ success: boolean }> {
    return this.broadcastService.deleteCampaign(tenantId, id);
  }
}

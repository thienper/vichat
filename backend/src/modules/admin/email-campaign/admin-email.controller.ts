import {
  Controller,
  Get,
  Post,
  Put,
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
import { AdminEmailService } from './admin-email.service';
import {
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  CreateEmailCampaignDto,
  SendTestEmailDto,
} from './dto/create-campaign.dto';

@Controller('admin/email')
@UseGuards(SuperAdminGuard)
export class AdminEmailController {
  constructor(private readonly emailService: AdminEmailService) {}

  // ── Active Job Progress Widget ──
  @Get('active-job')
  async getActiveJob() {
    return this.emailService.getActiveJob();
  }

  @Post('active-job/stop')
  async stopActiveJob(@Body('campaignId') campaignId?: string) {
    return this.emailService.stopActiveJob(campaignId);
  }

  @Post('active-job/dismiss')
  async dismissActiveJob(@Body('campaignId') campaignId?: string) {
    return this.emailService.dismissActiveJob(campaignId);
  }

  // ── Templates ──
  @Get('templates')
  async listTemplates(@Query('category') category?: string) {
    return this.emailService.listTemplates(category);
  }

  @Get('templates/:id')
  async getTemplate(@Param('id') id: string) {
    return this.emailService.getTemplate(id);
  }

  @Post('templates')
  async createTemplate(
    @Body() dto: CreateEmailTemplateDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.createTemplate(dto, adminId, adminEmail);
  }

  @Put('templates/:id')
  async updateTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateEmailTemplateDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.updateTemplate(id, dto, adminId, adminEmail);
  }

  @Delete('templates/:id')
  async deleteTemplate(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.deleteTemplate(id, adminId, adminEmail);
  }

  // ── Campaigns ──
  @Get('campaigns')
  async listCampaigns(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
  ) {
    return this.emailService.listCampaigns(resolvePage(page), resolveLimit(limit, 50), status);
  }

  @Get('campaigns/:id')
  async getCampaign(@Param('id') id: string) {
    return this.emailService.getCampaign(id);
  }

  @Post('campaigns')
  async createCampaign(
    @Body() dto: CreateEmailCampaignDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.createCampaign(dto, adminId, adminEmail);
  }

  @Put('campaigns/:id')
  async updateCampaign(
    @Param('id') id: string,
    @Body() dto: Partial<CreateEmailCampaignDto>,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.updateCampaign(id, dto, adminId, adminEmail);
  }

  @Patch('campaigns/:id/toggle')
  async toggleCampaignStatus(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.toggleCampaignStatus(id, adminId, adminEmail);
  }

  @Delete('campaigns/:id')
  async deleteCampaign(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.deleteCampaign(id, adminId, adminEmail);
  }

  @Post('campaigns/:id/send-now')
  async sendCampaignNow(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.emailService.startCampaign(id, adminId, adminEmail);
  }

  @Post('campaigns/:id/send-test')
  async sendTestEmail(
    @Param('id') id: string,
    @Body() dto: SendTestEmailDto,
  ) {
    return this.emailService.sendTestEmail(id, dto);
  }

  // ── Logs & Stats ──
  @Get('logs')
  async getLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('campaignId') campaignId?: string,
    @Query('search') search?: string,
  ) {
    return this.emailService.getEmailLogs({
      page: resolvePage(page),
      limit: resolveLimit(limit, 15),
      status,
      campaignId,
      search,
    });
  }

  @Get('logs/stats')
  async getLogStats() {
    return this.emailService.getEmailLogStats();
  }

  @Get('logs/:id')
  async getLogById(@Param('id') id: string) {
    return this.emailService.getEmailLogById(id);
  }

  @Delete('logs/:id')
  async deleteLog(@Param('id') id: string) {
    return this.emailService.deleteEmailLog(id);
  }

  @Post('logs/:id/resend')
  async resendLog(@Param('id') id: string) {
    return this.emailService.resendEmail(id);
  }
}

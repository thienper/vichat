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
import { AdminAiTemplateService } from './admin-ai-template.service';
import {
  CreateAiCategoryDto,
  UpdateAiCategoryDto,
  CreateAiIndustryTemplateDto,
  UpdateAiIndustryTemplateDto,
} from './dto/create-ai-template.dto';

@Controller('admin/ai-templates')
@UseGuards(SuperAdminGuard)
export class AdminAiTemplateController {
  constructor(private readonly aiService: AdminAiTemplateService) {}

  // ── Categories ──
  @Get('categories')
  async listCategories() {
    return this.aiService.listCategories(true);
  }

  @Post('categories')
  async createCategory(
    @Body() dto: CreateAiCategoryDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.createCategory(dto, adminId, adminEmail);
  }

  @Patch('categories/:id')
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateAiCategoryDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.updateCategory(id, dto, adminId, adminEmail);
  }

  @Delete('categories/:id')
  async deleteCategory(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.deleteCategory(id, adminId, adminEmail);
  }

  // ── Templates ──
  @Get('templates')
  async listTemplates(
    @Query('categoryId') categoryId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.aiService.listTemplates(
      categoryId,
      search,
      true,
      resolvePage(page),
      resolveLimit(limit),
    );
  }

  @Get('templates/:id')
  async getTemplate(@Param('id') id: string) {
    return this.aiService.getTemplate(id);
  }

  @Post('templates')
  async createTemplate(
    @Body() dto: CreateAiIndustryTemplateDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.createTemplate(dto, adminId, adminEmail);
  }

  @Patch('templates/:id')
  async updateTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateAiIndustryTemplateDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.updateTemplate(id, dto, adminId, adminEmail);
  }

  @Delete('templates/:id')
  async deleteTemplate(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.aiService.deleteTemplate(id, adminId, adminEmail);
  }
}

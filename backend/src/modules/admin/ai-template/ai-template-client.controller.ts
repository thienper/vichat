import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../../../shared/decorators/public.decorator';
import { AdminAiTemplateService } from './admin-ai-template.service';

@Controller('ai')
export class AiTemplateClientController {
  constructor(private readonly aiService: AdminAiTemplateService) {}

  @Public()
  @Get('industry-categories')
  async getCategories() {
    return this.aiService.listCategories(false);
  }

  @Public()
  @Get('industry-templates')
  async getTemplates(
    @Query('categoryId') categoryId?: string,
    @Query('search') search?: string,
  ) {
    return this.aiService.listTemplatesForClient(categoryId, search);
  }
}

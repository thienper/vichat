import { Controller, Get, Param, Query } from '@nestjs/common';
import { ArticleService } from './article.service';
import { Public } from '../../shared/decorators/public.decorator';

/**
 * Tin tức, blog marketing (công khai)
 */
@Public()
@Controller('article')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  @Get()
  async getArticles(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('featured') featured?: string,
  ) {
    return this.articleService.getPublishedArticles({
      page,
      limit,
      category,
      search,
      featured: featured !== undefined ? featured === 'true' : undefined,
    });
  }

  @Get('categories')
  async getCategories() {
    return this.articleService.getCategories();
  }

  @Get(':slug')
  async getArticleBySlug(@Param('slug') slug: string) {
    return this.articleService.getArticleBySlug(slug);
  }
}

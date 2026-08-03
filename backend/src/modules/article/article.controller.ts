import { Controller } from '@nestjs/common';
import { ArticleService } from './article.service';

/**
 * Tin tức, blog marketing
 */
@Controller('article')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  // TODO: Implement endpoints
}

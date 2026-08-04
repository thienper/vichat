import { Controller } from '@nestjs/common';
import { ArticleService } from './article.service';
import { Public } from '../../shared/decorators/public.decorator';

/**
 * Tin tức, blog marketing (công khai)
 */
@Public()
@Controller('article')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  // TODO: Implement endpoints
}

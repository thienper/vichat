import { Controller } from '@nestjs/common';
import { ContentService } from './content.service';

/**
 * Content Studio: bài đăng, lịch, duyệt
 */
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  // TODO: Implement endpoints
}

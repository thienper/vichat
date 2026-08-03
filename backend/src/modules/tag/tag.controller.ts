import { Controller } from '@nestjs/common';
import { TagService } from './tag.service';

/**
 * Nhãn phân loại khách hàng
 */
@Controller('tag')
export class TagController {
  constructor(private readonly tagService: TagService) {}

  // TODO: Implement endpoints
}

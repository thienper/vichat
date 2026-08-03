import { Controller } from '@nestjs/common';
import { WatermarkService } from './watermark.service';

/**
 * Đóng dấu watermark ảnh
 */
@Controller('watermark')
export class WatermarkController {
  constructor(private readonly watermarkService: WatermarkService) {}

  // TODO: Implement endpoints
}

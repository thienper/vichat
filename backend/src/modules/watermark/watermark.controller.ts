import { Controller } from '@nestjs/common';
import { WatermarkService } from './watermark.service';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * Đóng dấu watermark ảnh
 */
@Controller('watermark')
@RequireFeature('watermark')
export class WatermarkController {
  constructor(private readonly watermarkService: WatermarkService) {}

  // TODO: Implement endpoints
}

import { Controller } from '@nestjs/common';
import { LandingService } from './landing.service';

/**
 * Trang giới thiệu sản phẩm, bảng giá
 */
@Controller('landing')
export class LandingController {
  constructor(private readonly landingService: LandingService) {}

  // TODO: Implement endpoints
}

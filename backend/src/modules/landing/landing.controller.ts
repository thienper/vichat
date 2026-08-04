import { Controller } from '@nestjs/common';
import { LandingService } from './landing.service';
import { Public } from '../../shared/decorators/public.decorator';

/**
 * Trang giới thiệu sản phẩm, bảng giá (công khai)
 */
@Public()
@Controller('landing')
export class LandingController {
  constructor(private readonly landingService: LandingService) {}

  // TODO: Implement endpoints
}

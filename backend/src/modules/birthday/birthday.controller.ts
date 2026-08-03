import { Controller } from '@nestjs/common';
import { BirthdayService } from './birthday.service';

/**
 * Chúc mừng sinh nhật tự động
 */
@Controller('birthday')
export class BirthdayController {
  constructor(private readonly birthdayService: BirthdayService) {}

  // TODO: Implement endpoints
}

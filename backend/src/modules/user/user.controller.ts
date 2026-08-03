import { Controller } from '@nestjs/common';
import { UserService } from './user.service';

/**
 * Quản lý user, staff, phân quyền
 */
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // TODO: Implement endpoints
}

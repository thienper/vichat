import { Controller, Get } from '@nestjs/common';
import { UserService } from './user.service';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

/**
 * Quản lý user, staff, phân quyền
 */
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /** Current authenticated user's profile. Protected by the global JwtAuthGuard. */
  @Get('me')
  async me(@CurrentUser('id') userId: string) {
    return this.userService.getMe(userId);
  }
}

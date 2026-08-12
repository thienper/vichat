import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { STAFF_ROLES_KEY } from './staff-roles.decorator';

export type StaffRoleName = 'orgadmin' | 'manager' | 'staff';

/**
 * Guard kiểm tra `req.user.role` có nằm trong whitelist đặt bằng `@Roles(...)`.
 * Luôn kết hợp với JwtAuthGuard (global) để req.user đã được populate.
 *
 * Nếu controller/endpoint không khai báo @Roles thì mặc định cho phép mọi role đã login —
 * tuỳ service tự kiểm tra nghiệp vụ chi tiết hơn.
 */
@Injectable()
export class StaffRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<StaffRoleName[]>(
      STAFF_ROLES_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );
    if (!required || required.length === 0) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Không xác định được role người dùng');
    }

    if (!required.includes(user.role as StaffRoleName)) {
      throw new ForbiddenException(
        `Role '${user.role}' không có quyền thực hiện thao tác này`,
      );
    }
    return true;
  }
}

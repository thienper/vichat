import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Yêu cầu xác thực tài khoản quản trị viên');
    }

    if (user.role !== 'superadmin') {
      throw new ForbiddenException(
        'Truy cập bị từ chối: Chỉ SuperAdmin và đội ngũ phát triển ViChat mới có quyền thực hiện thao tác này',
      );
    }

    return true;
  }
}

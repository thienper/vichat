import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infra/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  role: string;
  sid: string;
}

/**
 * Validates Bearer JWTs, checks active status against DB, and attaches the user to `request.user`.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    // P0 Security: Fail-fast nếu JWT_SECRET chưa cấu hình.
    // Trước đây fallback sang secret hardcoded — bất kỳ ai đọc repo đều có thể forge
    // token hợp lệ. Bắt buộc cấu hình qua env để tránh silent misconfig.
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error(
        'JWT_SECRET is required but not set. Set it in environment variables before starting the server.',
      );
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub || !payload.sid) {
      throw new UnauthorizedException('Token xác thực không hợp lệ.');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
        refreshTokens: {
          some: {
            sessionId: payload.sid,
            revokedAt: null,
            expiresAt: { gt: new Date() },
          },
        },
      },
      select: {
        id: true,
        email: true,
        tenantId: true,
        isActive: true,
        role: { select: { name: true } },
        tenant: { select: { id: true, name: true, isActive: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Tài khoản đã bị khóa hoặc vô hiệu hóa. Vui lòng liên hệ quản trị viên.');
    }

    if (user.tenant && !user.tenant.isActive && user.role?.name?.toLowerCase() !== 'superadmin') {
      throw new UnauthorizedException('Doanh nghiệp của bạn đã bị tạm ngưng hoạt động. Vui lòng liên hệ quản trị viên.');
    }

    return {
      id: user.id,
      userId: user.id,
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role?.name?.toLowerCase() ?? (payload.role ? payload.role.toLowerCase() : 'staff'),
      sid: payload.sid,
      tenant: user.tenant,
    };
  }
}

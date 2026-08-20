import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  role: string;
}

/**
 * Validates Bearer JWTs and attaches the decoded payload to `request.user`.
 * Apply opt-in via `@UseGuards(JwtAuthGuard)` — not registered globally,
 * to avoid breaking modules that are not yet protected.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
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
    return {
      id: payload.sub,
      userId: payload.sub,
      sub: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      role: payload.role,
    };
  }
}

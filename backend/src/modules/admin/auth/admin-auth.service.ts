import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

export interface AdminAuthResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
    role: string;
    avatarUrl: string | null;
  };
}

const ADMIN_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

@Injectable()
export class AdminAuthService {
  private readonly logger = new Logger(AdminAuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  async login(dto: AdminLoginDto, ip?: string, userAgent?: string): Promise<AdminAuthResult> {
    const email = dto.email.toLowerCase().trim();

    const user = await this.prisma.user.findFirst({
      where: { email },
      include: { role: true, tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Tài khoản quản trị viên này đã bị tạm khóa');
    }

    if (user.role.name !== 'superadmin') {
      this.logger.warn(`Non-superadmin login attempt for admin panel: ${email}`);
      throw new ForbiddenException(
        'Truy cập bị từ chối: Tài khoản này không có quyền SuperAdmin quản trị nền tảng',
      );
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const sessionId = crypto.randomUUID();
    const rawToken = crypto.randomBytes(48).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        sessionId,
        expiresAt: new Date(Date.now() + ADMIN_SESSION_TTL_MS),
        userAgent,
        ip,
      },
    });

    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: 'superadmin',
      sid: sessionId,
    };

    const accessToken = this.jwtService.sign(payload);

    await this.auditLogService.log({
      adminId: user.id,
      adminEmail: user.email,
      action: 'ADMIN_LOGIN',
      entityType: 'auth',
      entityId: user.id,
      ipAddress: ip,
      userAgent,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: 'superadmin',
        avatarUrl: user.avatarUrl,
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user || user.role.name !== 'superadmin') {
      throw new UnauthorizedException('Tài khoản SuperAdmin không tồn tại hoặc đã bị thu hồi');
    }

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: 'superadmin',
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };
  }
}

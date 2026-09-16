import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { MailerService } from '../../infra/mailer.service';
import { JwtService } from '@nestjs/jwt';
import { QuickReplyService } from '../quick-reply/quick-reply.service';
import { getEffectivePermissions } from '../staff/permissions.constant';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

interface PendingRegister {
  email: string;
  phone: string;
  fullName: string;
  companyName: string;
  passwordHash: string;
  otp: string;
  expiresAt: number;
}

interface ClientMeta {
  userAgent?: string;
  ip?: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string; // raw opaque token — must be set as an HttpOnly cookie by the controller
  user: AuthUser;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  tenantName: string;
  role: string;
  permissions: string[];
  effectivePermissions: string[];
}

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  // In-memory store of registrations pending OTP verification.
  // NOTE: Single-instance only. For multi-instance deployments, move this to Redis.
  private pendingRegisters = new Map<string, PendingRegister>();
  private pendingForgotPasswords = new Map<string, { email: string; otp: string; expiresAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly jwtService: JwtService,
    private readonly quickReplyService: QuickReplyService,
  ) {}

  /**
   * Step 1: Register request — validate, hash password, send OTP via Gmail SMTP.
   */
  async sendRegisterOtp(data: {
    email: string;
    phone: string;
    fullName: string;
    companyName: string;
    password: string;
  }) {
    const { phone, fullName, companyName, password } = data;
    const email = data.email.toLowerCase().trim();

    const existingUser = await this.prisma.user.findFirst({
      where: { email },
    });

    if (existingUser) {
      throw new BadRequestException('Email này đã được đăng ký trên hệ thống!');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const passwordHash = await bcrypt.hash(password, 10);

    this.pendingRegisters.set(email, {
      email,
      phone,
      fullName,
      companyName,
      passwordHash,
      otp,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    const emailSent = await this.mailer.sendOtpEmail(email, otp, fullName);

    if (!emailSent) {
      this.logger.warn(`SMTP email send failed for ${email}, dev OTP: ${otp}`);
    }

    return {
      success: true,
      message: `Mã OTP xác thực đã được gửi tới email ${email}`,
      devOtp: process.env.NODE_ENV === 'development' ? otp : undefined,
    };
  }

  /**
   * Step 2: Verify OTP and create Tenant + User in PostgreSQL.
   * No auto-create fallback: an expired or missing pending registration is rejected.
   */
  async verifyOtpAndRegister(
    email: string,
    otp: string,
    meta: ClientMeta = {},
  ): Promise<Session> {
    const key = email.toLowerCase().trim();
    const pending = this.pendingRegisters.get(key);

    if (!pending) {
      throw new BadRequestException(
        'Phiên đăng ký không tồn tại hoặc đã hết hạn. Vui lòng đăng ký lại.',
      );
    }

    if (Date.now() > pending.expiresAt) {
      this.pendingRegisters.delete(key);
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại OTP.');
    }

    const submittedOtp = otp.trim();
    const devOtp =
      process.env.NODE_ENV === 'development' ? process.env.DEV_OTP : undefined;
    const otpValid =
      pending.otp === submittedOtp || (!!devOtp && submittedOtp === devOtp);

    if (!otpValid) {
      throw new BadRequestException('Mã OTP xác thực không chính xác!');
    }

    const role = await this.ensureRole('orgadmin');

    const slug =
      pending.companyName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-') +
      '-' +
      Math.floor(1000 + Math.random() * 9000);

    const proPackage = await this.prisma.package.findFirst({
      where: { slug: 'pro', isActive: true },
    });
    const freePackage = await this.prisma.package.findFirst({
      where: { slug: 'free', isActive: true },
    });

    const trialDays = proPackage?.trialDurationDays ?? 14;
    const isTrialEnabled = trialDays > 0;

    const tenant = await this.prisma.tenant.create({
      data: {
        name: pending.companyName,
        slug,
        packageId: isTrialEnabled ? (proPackage?.id ?? null) : (freePackage?.id ?? null),
        trialEndsAt: isTrialEnabled ? new Date(Date.now() + trialDays * 86400000) : null,
        hasUsedTrial: !isTrialEnabled,
      },
    });

    const username =
      pending.email.split('@')[0] + Math.floor(100 + Math.random() * 900);

    const user = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        roleId: role.id,
        username,
        email: pending.email,
        phone: pending.phone,
        passwordHash: pending.passwordHash,
        displayName: pending.fullName,
        isActive: true,
        activatedAt: new Date(),
      },
    });

    this.pendingRegisters.delete(key);

    // Seed 3 mẫu trả lời nhanh mặc định cho tenant mới
    await this.quickReplyService.seedDefaults(tenant.id, user.id).catch((err) => {
      this.logger.warn(`seedDefaults failed for tenant ${tenant.id}: ${err?.message}`);
    });

    return this.buildSession(user.id, meta);
  }

  /**
   * Login with email / username / phone & password against PostgreSQL.
   * No auto-create, no password rewrite: invalid credentials are rejected with 401.
   */
  async login(
    usernameOrEmail: string,
    password: string,
    meta: ClientMeta = {},
  ): Promise<Session> {
    const input = (usernameOrEmail || '').toLowerCase().trim();

    if (!input) {
      throw new BadRequestException(
        'Vui lòng nhập email, tên đăng nhập hoặc số điện thoại',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: input }, { username: input }, { phone: input }],
      },
      include: {
        tenant: true,
        role: true,
      },
    });

    // User must already exist — never auto-create on login.
    if (!user) {
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.',
      );
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const minutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );
      throw new UnauthorizedException(
        `Tài khoản tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${minutes} phút.`,
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await this.registerFailedLogin(user.id, user.failedLogins);
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không chính xác');
    }

    // Successful login — clear any prior failed-attempt state.
    if (user.failedLogins > 0 || user.lockedUntil) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
    }

    return this.buildSession(user.id, meta);
  }

  /**
   * Exchange a valid refresh token (from the HttpOnly cookie) for a new session.
   * Implements rotation + reuse detection: presenting an already-revoked token
   * revokes the entire family (suspected theft).
   */
  async refresh(rawToken: string | undefined, meta: ClientMeta = {}): Promise<Session> {
    if (!rawToken) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    }

    const tokenHash = this.hashToken(rawToken);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (!record) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    }

    // Reuse detection: a revoked token being presented again means it was
    // likely stolen. Revoke every token for this user to force re-login.
    if (record.revokedAt) {
      this.logger.warn(
        `Refresh token reuse detected for user ${record.userId} — revoking all tokens.`,
      );
      await this.revokeAllUserTokens(record.userId);
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: record.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: record.userId },
      include: { tenant: true, role: true },
    });

    if (!user || !user.isActive) {
      await this.revokeAllUserTokens(record.userId);
      throw new UnauthorizedException('Tài khoản không khả dụng.');
    }

    // Rotate: issue a new refresh token, revoke the current one.
    const newRecord = await this.createRefreshTokenRecord(user.id, meta);

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date(), replacedById: newRecord.id },
    });

    return {
      accessToken: this.signToken(user.id, user.email, user.tenantId, user.role.name),
      refreshToken: newRecord.raw,
      user: this.toAuthUser(user),
    };
  }

  /**
   * Logout: revoke the presented refresh token and clear the cookie.
   */
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = this.hashToken(rawToken);
    await this.prisma.refreshToken
      .updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);
  }

  // ── Helpers ──────────────────────────────────────────────

  private async buildSession(userId: string, meta: ClientMeta): Promise<Session> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true, role: true },
    });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại.');
    }

    const record = await this.createRefreshTokenRecord(user.id, meta);

    return {
      accessToken: this.signToken(
        user.id,
        user.email,
        user.tenantId,
        user.role.name,
        record.sessionId,
      ),
      refreshToken: record.raw,
      user: this.toAuthUser(user),
    };
  }

  private async createRefreshTokenRecord(
    userId: string,
    meta: ClientMeta,
    sessionId: string = crypto.randomUUID(),
  ) {
    const raw = crypto.randomBytes(48).toString('base64url');
    const tokenHash = this.hashToken(raw);
    const created = await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        sessionId,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        userAgent: meta.userAgent,
        ip: meta.ip,
      },
    });
    return { id: created.id, raw, sessionId };
  }

  private async revokeAllUserTokens(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private toAuthUser(user: {
    id: string;
    email: string;
    displayName: string | null;
    username: string;
    phone: string | null;
    tenant: { name: string } | null;
    role: { name: string };
    permissions?: string[];
  }): AuthUser {
    const customPermissions = (user as any).permissions || [];
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName || user.username,
      phone: user.phone,
      tenantName: user.tenant?.name || 'ViChat Store',
      role: user.role.name.toUpperCase(),
      permissions: customPermissions,
      effectivePermissions: getEffectivePermissions(user.role.name, customPermissions),
    };
  }

  private async ensureRole(name: string) {
    let role = await this.prisma.role.findUnique({ where: { name } });
    if (!role) {
      role = await this.prisma.role.create({ data: { name } });
    }
    return role;
  }

  /**
   * Increment failed login counter; lock the account once the threshold is reached.
   */
  private async registerFailedLogin(userId: string, currentFailures: number) {
    const failures = currentFailures + 1;
    const shouldLock = failures >= MAX_FAILED_LOGINS;
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLogins: shouldLock ? 0 : failures,
        lockedUntil: shouldLock ? new Date(Date.now() + LOCK_DURATION_MS) : null,
      },
    });
  }

  private signToken(
    sub: string,
    email: string,
    tenantId: string,
    role: string,
    sessionId?: string,
  ) {
    return this.jwtService.sign({ sub, email, tenantId, role, sid: sessionId });
  }

  /**
   * Yêu cầu gửi mã OTP khôi phục mật khẩu qua Email
   */
  async sendForgotPasswordOtp(emailInput: string) {
    const email = emailInput.toLowerCase().trim();
    const user = await this.prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException('Email này chưa được đăng ký trên hệ thống!');
    }

    // Không cho khôi phục mật khẩu nếu tài khoản đã bị vô hiệu hóa (tránh bypass
    // lệnh khóa của OrgAdmin/Manager bằng cách reset qua email).
    if (!user.isActive) {
      throw new BadRequestException(
        'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    this.pendingForgotPasswords.set(email, {
      email,
      otp,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    const emailSent = await this.mailer.sendForgotPasswordOtpEmail(
      email,
      otp,
      user.displayName || user.username || 'Người dùng',
    );

    if (!emailSent) {
      this.logger.warn(`SMTP forgot password OTP send failed for ${email}, dev OTP: ${otp}`);
    }

    return {
      success: true,
      message: 'Mã OTP khôi phục mật khẩu đã được gửi đến Email của bạn.',
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    };
  }

  /**
   * Xác thực mã OTP và đặt lại mật khẩu mới
   */
  async resetPassword(data: { email: string; otp: string; newPassword: string }) {
    const email = data.email.toLowerCase().trim();
    const pending = this.pendingForgotPasswords.get(email);

    if (!pending) {
      throw new BadRequestException('Chưa có yêu cầu khôi phục mật khẩu cho Email này!');
    }

    if (Date.now() > pending.expiresAt) {
      this.pendingForgotPasswords.delete(email);
      throw new BadRequestException('Mã OTP khôi phục mật khẩu đã hết hạn. Vui lòng yêu cầu lại.');
    }

    if (pending.otp !== data.otp.trim()) {
      throw new BadRequestException('Mã OTP không chính xác. Vui lòng kiểm tra lại.');
    }

    const user = await this.prisma.user.findFirst({ where: { email } });
    if (!user) {
      throw new BadRequestException('Không tìm thấy người dùng.');
    }

    // Chặn đặt lại mật khẩu cho user không còn active — tránh ai đó nhặt được
    // OTP trong email (race condition với OrgAdmin vừa khóa tài khoản).
    if (!user.isActive) {
      this.pendingForgotPasswords.delete(email);
      throw new BadRequestException(
        'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
      );
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        failedLogins: 0,
        lockedUntil: null,
      },
    });

    this.pendingForgotPasswords.delete(email);
    this.logger.log(`Password reset successfully for ${email}`);

    return {
      success: true,
      message: 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.',
    };
  }
}

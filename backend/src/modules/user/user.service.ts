import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { getEffectivePermissions } from '../staff/permissions.constant';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

export interface UploadedAvatarFile {
  buffer: Buffer;
  mimetype: string;
}

interface UserSessionRecord {
  id: string;
  sessionId: string;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgent: string | null;
  ip: string | null;
}

export interface UserSessionListItem {
  id: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgent: string | null;
  ip: string | null;
  isCurrent: boolean;
  status: 'active' | 'expired' | 'revoked';
  canRevoke: boolean;
  canDelete: boolean;
}

/**
 * Quản lý user, staff, phân quyền
 */
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
  ) {}

  /** Return the current user's profile (no secrets). */
  async getMe(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { tenant: true, role: true },
    });
    if (!user) return null;
    const customPermissions = (user as any).permissions || [];
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName || user.username,
      phone: user.phone,
      avatarUrl: user.avatarUrl ? this.mediaSign.signUrl(user.avatarUrl) : null,
      hasManagedAvatar: Boolean(user.avatarKey),
      role: user.role.name.toUpperCase(),
      tenant: { id: user.tenantId, name: user.tenant?.name },
      permissions: customPermissions,
      effectivePermissions: getEffectivePermissions(user.role.name, customPermissions),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.displayName === undefined && dto.phone === undefined) {
      throw new BadRequestException('Vui lòng thay đổi ít nhất một thông tin cá nhân');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    await this.assertCurrentPassword(dto.currentPassword, user.passwordHash);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.displayName !== undefined ? { displayName: dto.displayName } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      },
    });

    return this.requireProfile(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('Mật khẩu mới không được trùng với mật khẩu hiện tại');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    await this.assertCurrentPassword(dto.currentPassword, user.passwordHash);

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    this.logger.log(`User ${userId} successfully changed their password`);
    return { success: true, message: 'Đổi mật khẩu thành công' };
  }

  async replaceAvatar(
    userId: string,
    file: UploadedAvatarFile,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarKey: true },
    });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    this.assertAvatarContent(file);

    const key = `users/${userId}/avatars/${crypto.randomUUID()}.${this.avatarExtension(file.mimetype)}`;
    const avatarUrl = await this.r2Service.uploadFile(key, file.buffer, file.mimetype);

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl, avatarKey: key },
      });
    } catch (error) {
      await this.r2Service.deleteFile(key);
      throw error;
    }

    await this.deletePreviousAvatar(user.avatarKey, userId);
    return this.requireProfile(userId);
  }

  async deleteAvatar(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarKey: true },
    });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    if (!user.avatarKey) {
      throw new BadRequestException('Tài khoản hiện chưa có avatar do ViChat quản lý');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null, avatarKey: null },
    });
    await this.deletePreviousAvatar(user.avatarKey, userId);

    return this.requireProfile(userId);
  }

  async listSessions(
    userId: string,
    currentSessionId?: string,
    options: { limit?: number; cursor?: string } = {},
  ): Promise<{ sessions: UserSessionListItem[]; nextCursor: string | null }> {
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
    const cursor = options.cursor;
    const now = new Date();
    const SESSION_SELECT = {
      id: true,
      sessionId: true,
      createdAt: true,
      expiresAt: true,
      revokedAt: true,
      userAgent: true,
      ip: true,
    } as const;

    // 1. Active records — always returned in full (typically <10 devices/user).
    const activeRecords = (await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
      select: SESSION_SELECT,
    })) as UserSessionRecord[];

    // 2. Inactive records — cursor paginated on id (sibling-id order matches
    //    `createdAt DESC` because the `(userId, createdAt)` index is used).
    const inactivePage = (await this.prisma.refreshToken.findMany({
      where: {
        userId,
        OR: [{ revokedAt: { not: null } }, { expiresAt: { lte: now } }],
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: SESSION_SELECT,
    })) as UserSessionRecord[];

    const hasMore = inactivePage.length > limit;
    const inactiveSlice = hasMore ? inactivePage.slice(0, limit) : inactivePage;
    const nextCursor: string | null = hasMore
      ? inactiveSlice[inactiveSlice.length - 1].id
      : null;

    // 3. To keep grouping complete within a page (a single sessionId can have
    //    multiple inactive rotation records split across pages), one extra
    //    bounded query fetches ALL inactive siblings for the sessionIds in
    //    this page — 1 round-trip, not N+1.
    const distinctSessionIds = [...new Set(inactiveSlice.map((r) => r.sessionId))];
    const inactiveSiblings =
      distinctSessionIds.length === 0
        ? []
        : ((await this.prisma.refreshToken.findMany({
            where: {
              sessionId: { in: distinctSessionIds },
              OR: [{ revokedAt: { not: null } }, { expiresAt: { lte: now } }],
            },
            orderBy: { createdAt: 'desc' },
            select: SESSION_SELECT,
          })) as UserSessionRecord[]);

    // 4. Group active + inactive-siblings by sessionId.
    const grouped = new Map<string, UserSessionRecord[]>();
    for (const record of [...activeRecords, ...inactiveSiblings]) {
      const bucket = grouped.get(record.sessionId) ?? [];
      bucket.push(record);
      grouped.set(record.sessionId, bucket);
    }

    const sessions: UserSessionListItem[] = Array.from(grouped.entries()).map(
      ([sessionId, records]) => {
        const latest = records[0];
        const isActive = records.some(
          (s) => !s.revokedAt && s.expiresAt > now,
        );
        return {
          id: sessionId,
          createdAt: records[records.length - 1].createdAt,
          lastSeenAt: latest.createdAt,
          expiresAt: latest.expiresAt,
          revokedAt: latest.revokedAt,
          userAgent: latest.userAgent,
          ip: latest.ip,
          isCurrent: sessionId === currentSessionId,
          status: isActive
            ? 'active'
            : latest.revokedAt
              ? 'revoked'
              : 'expired',
          canRevoke: isActive,
          canDelete: !isActive,
        };
      },
    );

    return { sessions, nextCursor };
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.refreshToken.findFirst({
      where: {
        sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { sessionId: true },
    });
    if (!session) {
      throw new NotFoundException('Phiên đăng nhập không tồn tại hoặc đã hết hạn');
    }

    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        sessionId: session.sessionId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async deleteExpiredSession(userId: string, sessionId: string): Promise<void> {
    const records = await this.prisma.refreshToken.findMany({
      where: { userId, sessionId },
      select: { id: true, revokedAt: true, expiresAt: true },
    });

    if (records.length === 0) {
      throw new NotFoundException('Phiên đăng nhập không tồn tại');
    }

    const now = new Date();
    const isActive = records.some((r) => !r.revokedAt && r.expiresAt > now);
    if (isActive) {
      throw new BadRequestException(
        'Chỉ có thể xoá phiên đã đăng xuất hoặc hết hạn. Vui lòng đăng xuất phiên trước khi xoá.',
      );
    }

    await this.prisma.refreshToken.deleteMany({
      where: { userId, sessionId },
    });
  }

  async deleteAllExpiredSessions(userId: string): Promise<{ deletedCount: number }> {
    const now = new Date();
    const result = await this.prisma.refreshToken.deleteMany({
      where: {
        userId,
        OR: [
          { revokedAt: { not: null } },
          { expiresAt: { lte: now } },
        ],
      },
    });

    return { deletedCount: result.count };
  }

  private async requireProfile(userId: string) {
    const profile = await this.getMe(userId);
    if (!profile) throw new NotFoundException('Không tìm thấy tài khoản');
    return profile;
  }

  private async assertCurrentPassword(
    currentPassword: string,
    passwordHash: string,
  ): Promise<void> {
    const matches = await bcrypt.compare(currentPassword, passwordHash);
    if (!matches) throw new UnauthorizedException('Mật khẩu hiện tại không chính xác');
  }

  private assertAvatarContent(file: UploadedAvatarFile): void {
    const header = file.buffer.subarray(0, 12);
    const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    const isPng = header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isGif = header.subarray(0, 6).toString('ascii') === 'GIF87a' || header.subarray(0, 6).toString('ascii') === 'GIF89a';
    const isWebp = header.subarray(0, 4).toString('ascii') === 'RIFF' && header.subarray(8, 12).toString('ascii') === 'WEBP';
    const valid =
      (file.mimetype === 'image/jpeg' && isJpeg) ||
      (file.mimetype === 'image/png' && isPng) ||
      (file.mimetype === 'image/gif' && isGif) ||
      (file.mimetype === 'image/webp' && isWebp);
    if (!valid) {
      throw new BadRequestException('Nội dung file avatar không khớp với định dạng ảnh đã chọn');
    }
  }

  private avatarExtension(mimetype: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
    };
    return extensions[mimetype];
  }

  private async deletePreviousAvatar(avatarKey: string | null, userId: string): Promise<void> {
    if (!avatarKey) return;
    const deleted = await this.r2Service.deleteFile(avatarKey);
    if (!deleted) {
      this.logger.error(`Unable to delete retired avatar from R2 for user ${userId}: ${avatarKey}`);
    }
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../../infra/prisma.service';
import { MailerService } from '../../infra/mailer.service';
import { InboxGateway } from '../inbox/inbox.gateway';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ListStaffQuery } from './dto/list-staff.query';
import {
  StaffAuditLogDto,
  StaffQuotaDto,
  StaffResetPasswordResponseDto,
  StaffResponseDto,
} from './dto/staff-response.dto';
import { SetChannelAccessDto, ChannelSummaryDto } from './dto/channel-access.dto';
import { PackageFeaturesService } from '../package-features/package-features.service';
import {
  ActivateStaffDto,
  ActivationInfoDto,
  InviteStaffDto,
} from './dto/invite-staff.dto';
import { SetPermissionsDto } from './dto/set-permissions.dto';
import {
  ALL_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  PERMISSION_CATEGORIES,
  getDefaultPermissions,
  getEffectivePermissions,
} from './permissions.constant';
import { AccessibleChannelIds } from './staff-scope';

interface ActorContext {
  id: string;
  tenantId: string;
  role: 'orgadmin' | 'manager' | 'staff';
}

const BCRYPT_COST = 10;
const GEN_PWD_LEN = 12;
const INVITE_TOKEN_TTL_HOURS = 72; // link hết hạn sau 72h

/**
 * Quản lý & phân công nhân viên.
 * Implement đầy đủ 4 business rules trong docs/STAFF_MODULE_SPEC.md:
 *   BR-01 — onboarding do OrgAdmin/Manager thực hiện trong dashboard (kiểm tra tại controller)
 *   BR-02 — mọi query đều filter theo tenantId
 *   BR-03 — kiểm tra quota Package.maxStaff trước khi tạo
 *   BR-04 — RBAC scope (Manager chỉ tạo/sửa Staff; Staff không vào được controller này)
 */
@Injectable()
export class StaffService {
  private readonly logger = new Logger(StaffService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    private readonly packageFeatures: PackageFeaturesService,
  ) {}

  /**
   * P0 (Giao việc): khi 1 nhân viên bị vô hiệu hóa/xóa, mọi hội thoại đang mở
   * họ đang giữ phải tự động trả về "Chưa gán" — không có Team/backup-agent
   * nào để chuyển tới nên đây là lựa chọn an toàn nhất (staff/manager khác tự
   * nhận qua self-claim, hoặc orgadmin gán tay). Chạy trong transaction hiện
   * có của toggleActive/softDelete để không bao giờ lệch dữ liệu.
   *
   * P2 (Khóa hội thoại VIP): hội thoại đang `isLocked` bị loại khỏi danh sách
   * này — quản lý đã chủ động khóa để tự xử lý riêng, không được tự động bỏ
   * gán dù người giữ bị vô hiệu hóa.
   */
  private async unassignOpenConversations(
    tx: Prisma.TransactionClient,
    tenantId: string,
    targetUserId: string,
    actorId: string,
    reason: string,
  ): Promise<{ unassignedIds: string[]; lockedIds: string[] }> {
    const openConversations = await tx.conversation.findMany({
      where: { tenantId, assignedUserId: targetUserId, isDeleted: false },
      select: { id: true, isLocked: true },
    });
    const unassignedIds = openConversations.filter((c) => !c.isLocked).map((c) => c.id);
    // P2 (Khóa hội thoại VIP): hội thoại đang khóa KHÔNG bị tự động bỏ gán —
    // vẫn giữ nguyên assignedUserId trỏ tới người vừa bị vô hiệu hóa. Vì không
    // ai được thông báo qua kênh nào khác, phải báo riêng cho quản lý ở đây
    // để họ biết mà xử lý tay, chứ không được im lặng bỏ qua.
    const lockedIds = openConversations.filter((c) => c.isLocked).map((c) => c.id);

    if (unassignedIds.length > 0) {
      await tx.conversation.updateMany({
        where: { id: { in: unassignedIds } },
        data: { assignedUserId: null },
      });
      await tx.assignmentHistory.createMany({
        data: unassignedIds.map((conversationId) => ({
          tenantId,
          conversationId,
          fromUserId: targetUserId,
          toUserId: null,
          action: 'AUTO_UNASSIGN',
          reason,
          actorId,
        })),
      });
    }

    return { unassignedIds, lockedIds };
  }

  // ─── Public API ───────────────────────────────────────────────

  async list(actor: ActorContext, q: ListStaffQuery): Promise<StaffResponseDto[]> {
    const where: any = { tenantId: actor.tenantId };

    if (q.role) where.role = { name: q.role };
    if (q.status === 'active') where.isActive = true;
    if (q.status === 'inactive') where.isActive = false;
    if (q.includeDeleted !== 'true') {
      // Mặc định ẩn các tài khoản đã bị xóa cứng — soft-delete giữ lại isActive=false để
      // restore được; hard-delete thì row biến mất hoàn toàn.
    }
    if (q.search) {
      where.OR = [
        { username: { contains: q.search, mode: 'insensitive' } },
        { email: { contains: q.search, mode: 'insensitive' } },
        { displayName: { contains: q.search, mode: 'insensitive' } },
        { phone: { contains: q.search, mode: 'insensitive' } },
      ];
    }

    // Lọc theo channel — chỉ trả về user có quyền truy cập channel này.
    // Áp dụng khi ReassignModal cần danh sách người có thể nhận conversation của channel.
    if (q.channelId) {
      where.channelAccess = { some: { channelId: q.channelId } };
    }

    const users = await this.prisma.user.findMany({
      where,
      include: { role: true },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      take: 200,
    });

    return this.attachWorkload(actor.tenantId, users);
  }

  async getQuota(actor: ActorContext): Promise<StaffQuotaDto> {
    // Delegate cho PackageFeaturesService — đảm bảo đếm và giá trị max luôn
    // đồng bộ với mọi nơi khác (Admin UI, mobile, cron...).
    const usage = await this.packageFeatures.getQuotaUsage(actor.tenantId, 'maxStaff');
    return {
      current: usage.current,
      max: usage.max,
      percent: usage.percent,
      remaining: usage.unlimited ? Number.POSITIVE_INFINITY : usage.remaining,
    };
  }

  async create(actor: ActorContext, dto: CreateStaffDto): Promise<StaffResponseDto> {
    // BR-04 — Manager chỉ được tạo Staff
    this.assertCanManageRole(actor, dto.role);

    // BR-02 — username/email uniqueness phải scope theo tenant
    await this.assertUsernameEmailAvailable(actor.tenantId, dto.username, dto.email);

    // BR-03 — kiểm tra quota TRƯỚC khi tạo
    await this.assertQuotaAvailable(actor.tenantId);

    const role = await this.getRoleByName(dto.role);
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const now = new Date();

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          tenantId: actor.tenantId,
          roleId: role.id,
          username: dto.username,
          email: dto.email.toLowerCase(),
          phone: dto.phone ?? null,
          displayName: dto.displayName ?? null,
          passwordHash,
          isActive: true,
          activatedAt: now,
        },
        include: { role: true },
      });

      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: created.id,
          action: 'CREATE',
          meta: { role: dto.role, email: created.email },
        },
      });

      // Cấp quyền channel ngay khi tạo (atomic — nếu grant lỗi, user không được tạo).
      // Skip nếu dto.channelIds rỗng (default deny cho Manager/Staff).
      await this.grantInitialChannelAccess(tx, actor, created.id, dto.channelIds);

      return created;
    });

    this.logger.log(
      `Staff CREATE by ${actor.id} (${actor.role}) → user ${user.id} (${dto.role}) in tenant ${actor.tenantId}`,
    );

    return this.toResponse(user, { assignedConversations: 0, assignedCustomers: 0 });
  }

  // ─── Invite via email ──────────────────────────────────────

  /**
   * Mời nhân viên qua email. Tạo user isActive=false với activationToken,
   * gửi email link kích hoạt. Nhân viên click link → đặt password → active.
   *
   * BR-03 — kiểm tra quota trước khi tạo row (mặc dù user inactive vẫn chiếm quota).
   * BR-04 — Manager chỉ invite được role='staff'.
   * Nếu email đã tồn tại trong tenant (cả active lẫn inactive) → 409.
   */
  async invite(actor: ActorContext, dto: InviteStaffDto): Promise<{ userId: string; emailSent: boolean }> {
    this.assertCanManageRole(actor, dto.role);
    // BR-03 — quota vẫn tính cả user pending (đã có activationToken).
    await this.assertQuotaAvailable(actor.tenantId);

    const email = dto.email.toLowerCase().trim();

    // Email đã tồn tại trong tenant (active hoặc đang chờ kích hoạt) → không invite nữa.
    const existing = await this.prisma.user.findFirst({
      where: { tenantId: actor.tenantId, email },
      select: { id: true, isActive: true, activationToken: true },
    });
    if (existing) {
      if (!existing.isActive && existing.activationToken) {
        throw new ConflictException(
          'Email này đã được mời trước đó và đang chờ kích hoạt. Vui lòng dùng chức năng "Gửi lại lời mời".',
        );
      }
      throw new ConflictException('Email đã tồn tại trong tenant');
    }

    const role = await this.getRoleByName(dto.role);
    const activationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + INVITE_TOKEN_TTL_HOURS * 3600 * 1000);

    // Username gợi ý từ email (unique trong tenant — nếu trùng sẽ được FE sửa lúc kích hoạt).
    const suggestedUsername = await this.suggestUsername(actor.tenantId, email);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          tenantId: actor.tenantId,
          roleId: role.id,
          username: suggestedUsername,
          email,
          displayName: dto.displayName ?? null,
          passwordHash: 'pending-invite', // placeholder — sẽ bị thay khi activate
          isActive: false,
          activationToken,
          // Cột riêng cho TTL — không bị bump bởi các update khác (Finding 3).
          activationExpiresAt: expiresAt,
        },
        include: { role: true },
      });

      // Audit log INVITE
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: created.id,
          action: 'INVITE',
          meta: { email, role: dto.role, expiresAt: expiresAt.toISOString() },
        },
      });

      // Cấp quyền channel ngay khi mời — user sẽ có quyền khi activate.
      await this.grantInitialChannelAccess(tx, actor, created.id, dto.channelIds);

      return created;
    });

    // Gửi email
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: actor.tenantId },
      select: { name: true },
    });
    const emailSent = await this.sendInviteEmail({
      toEmail: email,
      name: dto.displayName || email,
      tenantName: tenant?.name ?? 'ViChat',
      activationToken,
      role: dto.role,
    });

    this.logger.log(
      `Staff INVITE by ${actor.id} (${actor.role}) → ${email} (role=${dto.role}) in tenant ${actor.tenantId}, emailSent=${emailSent}`,
    );

    return { userId: user.id, emailSent };
  }

  /**
   * Lấy thông tin kích hoạt qua token (public — không cần login).
   * Trả về email + displayName + suggestedUsername để FE hiển thị form.
   * Throw nếu token không tồn tại / đã active / hết hạn.
   */
  async getActivationInfo(token: string): Promise<ActivationInfoDto> {
    if (!token || token.length < 16) {
      throw new BadRequestException('Token kích hoạt không hợp lệ');
    }

    const user = await this.prisma.user.findFirst({
      where: { activationToken: token },
      include: { role: true },
    });

    if (!user) {
      throw new NotFoundException('Link kích hoạt không hợp lệ hoặc đã được sử dụng');
    }
    if (user.isActive) {
      throw new UnprocessableEntityException('Tài khoản đã được kích hoạt trước đó');
    }

    // Check TTL — dựa vào cột riêng activationExpiresAt (set lúc invite / resendInvite),
    // không phụ thuộc updatedAt (Finding 3).
    if (!user.activationExpiresAt || user.activationExpiresAt.getTime() <= Date.now()) {
      throw new UnprocessableEntityException('Link kích hoạt đã hết hạn. Vui lòng yêu cầu gửi lại lời mời.');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: { name: true },
    });

    return {
      email: user.email,
      displayName: user.displayName,
      role: (user.role.name === 'manager' ? 'manager' : 'staff') as 'manager' | 'staff',
      tenantName: tenant?.name ?? 'ViChat',
      expiresAt: user.activationExpiresAt.toISOString(),
      hasPreassignedUsername: !!user.username,
      suggestedUsername: user.username,
    };
  }

  /**
   * Kích hoạt tài khoản từ token (public — không cần login).
   * Set password, isActive=true, xoá activationToken.
   */
  async activate(dto: ActivateStaffDto): Promise<StaffResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { activationToken: dto.token },
      include: { role: true },
    });

    if (!user) {
      throw new NotFoundException('Link kích hoạt không hợp lệ hoặc đã được sử dụng');
    }
    if (user.isActive) {
      throw new UnprocessableEntityException('Tài khoản đã được kích hoạt trước đó');
    }

    if (!user.activationExpiresAt || user.activationExpiresAt.getTime() <= Date.now()) {
      throw new UnprocessableEntityException('Link kích hoạt đã hết hạn. Vui lòng yêu cầu gửi lại lời mời.');
    }

    // Validate username nếu FE gửi lên (optional override)
    let finalUsername = user.username;
    if (dto.username && dto.username.trim() && dto.username.trim() !== user.username) {
      const newUsername = dto.username.trim();
      const taken = await this.prisma.user.findFirst({
        where: { tenantId: user.tenantId, username: newUsername, NOT: { id: user.id } },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException('Username đã tồn tại trong tenant');
      }
      finalUsername = newUsername;
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        username: finalUsername,
        passwordHash,
        isActive: true,
        activatedAt: new Date(),
        activationToken: null,
        activationExpiresAt: null,
        failedLogins: 0,
        lockedUntil: null,
      },
      include: { role: true },
    });

    await this.prisma.staffAuditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.id, // self
        targetId: user.id,
        action: 'ACTIVATE',
        meta: { email: user.email },
      },
    });

    this.logger.log(`Staff ACTIVATE user ${user.id} (${user.email})`);

    return this.toResponse(updated, { assignedConversations: 0, assignedCustomers: 0 });
  }

  /**
   * Gửi lại lời mời cho user đang ở trạng thái pending.
   * Cập nhật updatedAt để reset TTL + rotate token.
   */
  async resendInvite(
    actor: ActorContext,
    userId: string,
  ): Promise<{ emailSent: boolean }> {
    const target = await this.findScopedOrThrow(actor.tenantId, userId);
    if (target.isActive) {
      throw new UnprocessableEntityException('Tài khoản đã được kích hoạt');
    }
    if (!target.activationToken) {
      throw new UnprocessableEntityException('Tài khoản không ở trạng thái chờ kích hoạt');
    }

    const newToken = crypto.randomBytes(32).toString('hex');
    const newExpiresAt = new Date(Date.now() + INVITE_TOKEN_TTL_HOURS * 3600 * 1000);
    await this.prisma.user.update({
      where: { id: target.id },
      data: {
        activationToken: newToken,
        activationExpiresAt: newExpiresAt,
      },
    });

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: actor.tenantId },
      select: { name: true },
    });

    const emailSent = await this.sendInviteEmail({
      toEmail: target.email,
      name: target.displayName || target.email,
      tenantName: tenant?.name ?? 'ViChat',
      activationToken: newToken,
      role: (target.role.name === 'manager' ? 'manager' : 'staff') as 'manager' | 'staff',
    });

    await this.prisma.staffAuditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorId: actor.id,
        targetId: target.id,
        action: 'RESEND_INVITE',
        meta: { email: target.email },
      },
    });

    this.logger.log(`Staff RESEND_INVITE by ${actor.id} → user ${target.id}, emailSent=${emailSent}`);

    return { emailSent };
  }

  /** Sinh username unique trong tenant từ email — fallback thêm suffix nếu trùng. */
  private async suggestUsername(tenantId: string, email: string): Promise<string> {
    const localPart = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24) || 'user';
    let candidate = localPart;
    for (let i = 0; i < 10; i++) {
      const taken = await this.prisma.user.findFirst({
        where: { tenantId, username: candidate },
        select: { id: true },
      });
      if (!taken) return candidate;
      candidate = `${localPart}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    return `${localPart}${Date.now().toString(36).slice(-6)}`;
  }

  /** Gửi email mời kích hoạt — HTML template inline. */
  private async sendInviteEmail(params: {
    toEmail: string;
    name: string;
    tenantName: string;
    activationToken: string;
    role: 'manager' | 'staff';
  }): Promise<boolean> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    if (!frontendUrl) {
      // Throw để tránh gửi mail với link localhost → user click vào không hoạt động.
      // Bắt buộc set FRONTEND_URL trong .env (vd: https://app.viechat.vn cho prod).
      throw new Error(
        'FRONTEND_URL chưa được cấu hình trong .env. Vui lòng thêm FRONTEND_URL=https://your-domain.com (KHÔNG có trailing slash).',
      );
    }
    const activateUrl = `${frontendUrl.replace(/\/+$/, '')}/activate?token=${params.activationToken}`;
    const from = this.configService.get<string>('SMTP_FROM', 'noreply@viechat.vn');
    const roleLabel = params.role === 'manager' ? 'Quản lý' : 'Nhân viên';

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; padding-bottom: 20px; border-bottom: 1px solid #f1f5f9;">
          <h1 style="color: #086AD8; margin: 0; font-size: 28px; font-weight: 800;">ViChat</h1>
          <p style="color: #64748b; font-size: 13px; margin-top: 4px; font-weight: 600;">Nền Tảng SaaS Chăm Sóc Khách Hàng Đa Kênh</p>
        </div>

        <div style="padding: 24px 0;">
          <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 12px;">Lời mời tham gia ${this.escapeHtml(params.tenantName)}</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">Xin chào <strong>${this.escapeHtml(params.name)}</strong>,</p>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">
            Bạn được mời tham gia <strong>${this.escapeHtml(params.tenantName)}</strong> trên ViChat với vai trò
            <strong>${roleLabel}</strong>. Vui lòng click nút bên dưới để kích hoạt tài khoản và đặt mật khẩu.
          </p>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${activateUrl}" style="display: inline-block; padding: 14px 32px; background-color: #086AD8; color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px;">
              Kích hoạt tài khoản
            </a>
          </div>

          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
            Hoặc copy link sau vào trình duyệt:<br />
            <a href="${activateUrl}" style="color: #086AD8; word-break: break-all; font-size: 12px;">${activateUrl}</a>
          </p>

          <p style="color: #64748b; font-size: 13px; line-height: 1.5; margin-top: 16px;">
            Link có hiệu lực trong <strong>${INVITE_TOKEN_TTL_HOURS} giờ</strong>. Nếu bạn không yêu cầu lời mời này, vui lòng bỏ qua email.
          </p>
        </div>

        <div style="text-align: center; padding-top: 20px; border-top: 1px solid #f1f5f9; color: #94a3b8; font-size: 12px;">
          <p style="margin: 0;">© 2026 ViChat SaaS Platform. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      // Tái sử dụng transporter của MailerService (chỉ expose 2 method OTP ở public,
      // nên ta gọi thẳng qua field `transporter` private — đã có sẵn từ nodemailer.createTransport).
      const transporter = (this.mailerService as any).transporter;
      const info = await transporter.sendMail({
        from: `"ViChat" <${from}>`,
        to: params.toEmail,
        subject: `[ViChat] Lời mời tham gia ${params.tenantName}`,
        html,
      });
      this.logger.log(`Invite email sent to ${params.toEmail} (Message ID: ${info.messageId})`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to send invite email to ${params.toEmail}:`, err as Error);
      return false;
    }
  }

  async update(
    actor: ActorContext,
    id: string,
    dto: UpdateStaffDto,
  ): Promise<StaffResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];

    if (target.id === actor.id) {
      throw new ForbiddenException(
        'Không thể chỉnh sửa hồ sơ của chính mình tại Quản lý nhân viên. Vui lòng vào Thông tin cá nhân để xác thực mật khẩu.',
      );
    }

    // BR-04 — OrgAdmin đủ quyền với mọi role trong tenant; Manager chỉ với Staff;
    // không ai được sửa OrgAdmin.
    this.assertCanManageTarget(actor, targetRole, target.id);

    if (dto.role && dto.role !== targetRole) {
      this.assertCanManageRole(actor, dto.role);
      if (targetRole === 'orgadmin') {
        throw new UnprocessableEntityException(
          'Không thể thay đổi role của Chủ doanh nghiệp',
        );
      }
    }

    if (dto.email && target.email && dto.email.toLowerCase() !== target.email.toLowerCase()) {
      await this.assertUsernameEmailAvailable(
        actor.tenantId,
        undefined,
        dto.email,
        target.id,
      );
    }

    const newRoleId = dto.role
      ? (await this.getRoleByName(dto.role)).id
      : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: target.id },
        data: {
          ...(dto.displayName !== undefined ? { displayName: dto.displayName } : {}),
          ...(dto.email !== undefined ? { email: dto.email.toLowerCase() } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
          ...(newRoleId !== undefined ? { roleId: newRoleId } : {}),
          ...(dto.maxConcurrentConversations !== undefined
            ? { maxConcurrentConversations: dto.maxConcurrentConversations }
            : {}),
        },
        include: { role: true },
      });

      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: u.id,
          action: dto.role && dto.role !== targetRole ? 'ROLE_CHANGE' : 'UPDATE',
          meta: {
            before: {
              displayName: target.displayName,
              email: target.email,
              phone: target.phone,
              avatarUrl: target.avatarUrl,
              role: targetRole,
            },
            after: {
              displayName: u.displayName,
              email: u.email,
              phone: u.phone,
              avatarUrl: u.avatarUrl,
              role: u.role.name,
            },
          },
        },
      });

      return u;
    });

    this.logger.log(`Staff UPDATE by ${actor.id} → user ${updated.id}`);

    return this.attachWorkloadForOne(actor.tenantId, updated);
  }

  async toggleActive(
    actor: ActorContext,
    id: string,
  ): Promise<StaffResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];

    this.assertCanManageTarget(actor, targetRole, target.id);
    if (targetRole === 'orgadmin' && target.id !== actor.id) {
      throw new UnprocessableEntityException(
        'Không thể thay đổi trạng thái của Chủ doanh nghiệp khác',
      );
    }
    if (target.id === actor.id) {
      throw new BadRequestException('Không thể tự khóa tài khoản của chính mình');
    }

    const { user: updated, unassignedConversationIds, lockedConversationIds } = await this.prisma.$transaction(async (tx) => {
      const next = !target.isActive;
      const u = await tx.user.update({
        where: { id: target.id },
        data: {
          isActive: next,
          // Khi kích hoạt lại, xoá trạng thái lockedUntil để nhân viên đăng nhập được ngay.
          ...(next ? { lockedUntil: null, failedLogins: 0 } : {}),
        },
        include: { role: true },
      });
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: u.id,
          action: 'TOGGLE_ACTIVE',
          meta: { isActive: next },
        },
      });

      // P0 (Giao việc): khi khóa tài khoản, trả các hội thoại đang mở của họ
      // về "Chưa gán" — kích hoạt lại không cần gán lại tự động (manager tự quyết).
      let unassignedConversationIds: string[] = [];
      let lockedConversationIds: string[] = [];
      if (!next) {
        // Thu hồi toàn bộ refresh tokens
        await tx.refreshToken.updateMany({
          where: { userId: target.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });

        const result = await this.unassignOpenConversations(
          tx,
          actor.tenantId,
          target.id,
          actor.id,
          'Nhân viên bị vô hiệu hóa tài khoản',
        );
        unassignedConversationIds = result.unassignedIds;
        lockedConversationIds = result.lockedIds;
      }

      return { user: u, unassignedConversationIds, lockedConversationIds };
    });

    if (!updated.isActive) {
      await this.inboxGateway.emitUserBlocked(target.id);
    }

    this.logger.log(
      `Staff TOGGLE_ACTIVE by ${actor.id} → user ${updated.id} isActive=${updated.isActive}` +
        (unassignedConversationIds.length
          ? `, ${unassignedConversationIds.length} hội thoại tự động bỏ gán`
          : '') +
        (lockedConversationIds.length
          ? `, ${lockedConversationIds.length} hội thoại đang khóa giữ nguyên (đã báo quản lý)`
          : ''),
    );

    for (const conversationId of unassignedConversationIds) {
      this.inboxGateway.emitConversationUpdated(actor.tenantId, {
        id: conversationId,
        assignedUserId: null,
      });
    }
    // P2 (Khóa hội thoại VIP): hội thoại đang khóa không bị bỏ gán tự động, vẫn
    // trỏ tới nhân viên vừa bị vô hiệu hóa — báo riêng cho quản lý để xử lý tay.
    for (const conversationId of lockedConversationIds) {
      this.inboxGateway.emitUnassignedAlert(actor.tenantId, {
        conversationId,
        reason: 'locked_holder_deactivated',
        deactivatedUserId: target.id,
      });
    }

    return this.attachWorkloadForOne(actor.tenantId, updated);
  }

  async resetPassword(
    actor: ActorContext,
    id: string,
    dto: ResetPasswordDto,
  ): Promise<StaffResetPasswordResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];
    this.assertCanManageTarget(actor, targetRole, target.id);
    if (targetRole === 'orgadmin' && target.id !== actor.id) {
      throw new UnprocessableEntityException(
        'Không thể đặt lại mật khẩu của Chủ doanh nghiệp khác',
      );
    }

    const generated =
      dto.generateOnly || !dto.newPassword
        ? this.generatePassword(GEN_PWD_LEN)
        : dto.newPassword;
    const passwordHash = await bcrypt.hash(generated, BCRYPT_COST);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: {
          passwordHash,
          failedLogins: 0,
          lockedUntil: null,
        },
      });
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: target.id,
          action: 'RESET_PASSWORD',
          meta: { generated: dto.generateOnly || !dto.newPassword },
        },
      });
    });

    this.logger.log(`Staff RESET_PASSWORD by ${actor.id} → user ${target.id}`);

    // Plain-text mật khẩu trả về 1 lần duy nhất, FE có trách nhiệm che giấu ngay sau khi copy.
    return { userId: target.id, newPassword: generated };
  }

  async softDelete(actor: ActorContext, id: string): Promise<StaffResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];
    // OrgAdmin: tất cả. Manager: chỉ Staff. Tránh "kẻ cấp dưới xóa đồng nghiệp cùng cấp / cấp trên".
    this.assertCanManageTarget(actor, targetRole, target.id);
    if (targetRole === 'orgadmin') {
      throw new UnprocessableEntityException(
        'Không thể xóa Chủ doanh nghiệp',
      );
    }
    if (target.id === actor.id) {
      throw new BadRequestException('Không thể tự xóa chính mình');
    }

    const { user: updated, unassignedConversationIds, lockedConversationIds } = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: target.id },
        data: { isActive: false },
        include: { role: true },
      });
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: u.id,
          action: 'SOFT_DELETE',
        },
      });

      // Thu hồi toàn bộ refresh tokens
      await tx.refreshToken.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      // P0 (Giao việc): xóa mềm cũng phải trả hội thoại đang mở về "Chưa gán",
      // cùng lý do với deactivate — không có nơi nào khác để chuyển tới.
      const { unassignedIds, lockedIds } = await this.unassignOpenConversations(
        tx,
        actor.tenantId,
        target.id,
        actor.id,
        'Nhân viên đã bị xóa khỏi hệ thống',
      );

      return { user: u, unassignedConversationIds: unassignedIds, lockedConversationIds: lockedIds };
    });

    await this.inboxGateway.emitUserBlocked(target.id);

    this.logger.log(
      `Staff SOFT_DELETE by ${actor.id} → user ${updated.id}` +
        (unassignedConversationIds.length
          ? `, ${unassignedConversationIds.length} hội thoại tự động bỏ gán`
          : '') +
        (lockedConversationIds.length
          ? `, ${lockedConversationIds.length} hội thoại đang khóa giữ nguyên (đã báo quản lý)`
          : ''),
    );

    for (const conversationId of lockedConversationIds) {
      this.inboxGateway.emitUnassignedAlert(actor.tenantId, {
        conversationId,
        reason: 'locked_holder_deactivated',
        deactivatedUserId: target.id,
      });
    }

    for (const conversationId of unassignedConversationIds) {
      this.inboxGateway.emitConversationUpdated(actor.tenantId, {
        id: conversationId,
        assignedUserId: null,
      });
    }

    return this.attachWorkloadForOne(actor.tenantId, updated);
  }

  async restore(actor: ActorContext, id: string): Promise<StaffResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];
    // OrgAdmin: tất cả. Manager: chỉ Staff (giữ thống nhất với softDelete/hardDelete).
    this.assertCanManageTarget(actor, targetRole, target.id);

    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: target.id },
        data: { isActive: true, lockedUntil: null, failedLogins: 0 },
        include: { role: true },
      });
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: u.id,
          action: 'RESTORE',
        },
      });
      return u;
    });

    this.logger.log(`Staff RESTORE by ${actor.id} → user ${updated.id}`);
    return this.attachWorkloadForOne(actor.tenantId, updated);
  }

  async hardDelete(actor: ActorContext, id: string): Promise<{ success: true }> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name as ActorContext['role'];
    // OrgAdmin: tất cả. Manager: chỉ Staff (giữ thống nhất với softDelete).
    this.assertCanManageTarget(actor, targetRole, target.id);
    if (targetRole === 'orgadmin') {
      throw new UnprocessableEntityException('Không thể xóa Chủ doanh nghiệp');
    }
    if (target.id === actor.id) {
      throw new BadRequestException('Không thể tự xóa chính mình');
    }

    await this.prisma.$transaction(async (tx) => {
      // Audit log viết TRƯỚC khi xóa user — nếu FK cascade chặn xóa, audit row vẫn còn
      // để truy vết. Nếu xóa user trước rồi mới audit mà delete fail → mất dấu vết.
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: target.id,
          action: 'HARD_DELETE',
          meta: { username: target.username, email: target.email, role: targetRole },
        },
      });
      // Revoke refresh tokens trước (an toàn hơn để user bị xóa không có phiên treo).
      await tx.refreshToken.deleteMany({ where: { userId: target.id } });
      await tx.user.delete({ where: { id: target.id } });
    });

    this.logger.log(`Staff HARD_DELETE by ${actor.id} → user ${target.id}`);
    return { success: true };
  }

  async getAuditLog(
    actor: ActorContext,
    targetId: string,
  ): Promise<StaffAuditLogDto[]> {
    // Không cho phép nhân viên xem audit của người khác.
    await this.findScopedOrThrow(actor.tenantId, targetId);

    const rows = await this.prisma.staffAuditLog.findMany({
      where: { tenantId: actor.tenantId, targetId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return rows.map((r) => ({
      id: r.id,
      actorId: r.actorId,
      targetId: r.targetId,
      action: r.action,
      meta: (r.meta as Record<string, unknown> | null) ?? null,
      createdAt: r.createdAt,
    }));
  }

  // ─── Channel Access ─────────────────────────────────────────

  /**
   * Lấy danh sách channels user được phép truy cập.
   * OrgAdmin không có row trong bảng StaffChannelAccess (full quyền) → trả mảng rỗng
   * về mặt data shape cho UI, nhưng semantics là "không giới hạn".
   */
  async getChannelAccess(
    actor: ActorContext,
    userId: string,
  ): Promise<ChannelSummaryDto[]> {
    await this.findScopedOrThrow(actor.tenantId, userId);

    const rows = await this.prisma.staffChannelAccess.findMany({
      where: { tenantId: actor.tenantId, userId },
      include: {
        channel: {
          select: {
            id: true,
            tenantId: true,
            platform: true,
            name: true,
            avatarUrl: true,
            isConnected: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((r) => ({
      id: r.channel.id,
      tenantId: r.channel.tenantId,
      platform: r.channel.platform,
      name: r.channel.name,
      avatarUrl: r.channel.avatarUrl ?? null,
      isConnected: r.channel.isConnected,
    }));
  }

  /**
   * Set replace-all channel access cho 1 user.
   * - OrgAdmin: chỉ cấp được cho Manager/Staff (BR-04 tương tự assertCanManageTarget).
   * - Manager: chỉ cấp cho Staff trong tenant.
   * - Validate: từng channelId phải tồn tại + thuộc cùng tenant.
   * - Transaction: deleteMany + createMany + audit log CHANNEL_ACCESS_CHANGED.
   */
  async setChannelAccess(
    actor: ActorContext,
    userId: string,
    dto: SetChannelAccessDto,
  ): Promise<ChannelSummaryDto[]> {
    const target = await this.findScopedOrThrow(actor.tenantId, userId);
    const targetRole = target.role.name as ActorContext['role'];
    if (targetRole === 'orgadmin') {
      // OrgAdmin luôn full quyền — không cần (và không nên) lưu row access.
      throw new UnprocessableEntityException(
        'Chủ doanh nghiệp có quyền truy cập tất cả kênh, không thể chỉnh sửa',
      );
    }
    this.assertCanManageTarget(actor, targetRole, target.id);

    // Validate channels thuộc tenant.
    if (dto.channelIds.length > 0) {
      const found = await this.prisma.channel.findMany({
        where: { id: { in: dto.channelIds }, tenantId: actor.tenantId },
        select: { id: true },
      });
      const foundSet = new Set(found.map((c) => c.id));
      const missing = dto.channelIds.filter((id) => !foundSet.has(id));
      if (missing.length > 0) {
        throw new NotFoundException(
          `Channel không tồn tại hoặc không thuộc tenant: ${missing.join(', ')}`,
        );
      }
    }

    const previous = await this.prisma.staffChannelAccess.findMany({
      where: { userId: target.id },
      select: { channelId: true },
    });
    const previousIds = new Set(previous.map((p) => p.channelId));
    const nextIds = new Set(dto.channelIds);
    const added = [...nextIds].filter((id) => !previousIds.has(id));
    const removed = [...previousIds].filter((id) => !nextIds.has(id));

    if (added.length === 0 && removed.length === 0) {
      // Không có thay đổi, trả về state hiện tại mà không ghi audit log.
      return this.getChannelAccess(actor, userId);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.staffChannelAccess.deleteMany({
        where: { userId: target.id },
      });
      if (dto.channelIds.length > 0) {
        await tx.staffChannelAccess.createMany({
          data: dto.channelIds.map((channelId) => ({
            tenantId: actor.tenantId,
            userId: target.id,
            channelId,
            grantedBy: actor.id,
          })),
        });
      }
      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: target.id,
          action: 'CHANNEL_ACCESS_CHANGED',
          meta: { added, removed },
        },
      });
    });

    this.logger.log(
      `Staff CHANNEL_ACCESS_CHANGED by ${actor.id} (${actor.role}) → user ${target.id}: +${added.length}/-${removed.length}`,
    );

    return this.getChannelAccess(actor, userId);
  }

  /**
   * Cấp quyền channel ngay khi tạo user (dùng cho create() + invite()).
   *
   * Khác setChannelAccess():
   *  - Không cho phép grant nếu target là OrgAdmin (full quyền sẵn).
   *  - Skip nếu channelIds rỗng/undefined (default deny).
   *  - Validate mọi channelId phải thuộc tenant.
   *  - Ghi audit log CHANNEL_ACCESS_CHANGED với added = full list, removed = [].
   *
   * Phải chạy trong transaction (truyền `tx`) cùng với user.create để đảm bảo
   * atomic — nếu grant lỗi thì user cũng không được tạo.
   */
  private async grantInitialChannelAccess(
    tx: any,
    actor: ActorContext,
    userId: string,
    channelIds: string[] | undefined,
  ): Promise<void> {
    if (!channelIds || channelIds.length === 0) return;

    const found = await tx.channel.findMany({
      where: { id: { in: channelIds }, tenantId: actor.tenantId },
      select: { id: true },
    });
    const foundSet = new Set(found.map((c) => c.id));
    const missing = channelIds.filter((id) => !foundSet.has(id));
    if (missing.length > 0) {
      throw new NotFoundException(
        `Channel không tồn tại hoặc không thuộc tenant: ${missing.join(', ')}`,
      );
    }

    await tx.staffChannelAccess.createMany({
      data: channelIds.map((channelId) => ({
        tenantId: actor.tenantId,
        userId,
        channelId,
        grantedBy: actor.id,
      })),
    });

    await tx.staffAuditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorId: actor.id,
        targetId: userId,
        action: 'CHANNEL_ACCESS_CHANGED',
        meta: { added: channelIds, removed: [], source: 'initial_grant' },
      },
    });
  }

  /**
   * Helper chung — lấy danh sách channelId user được phép truy cập.
   *   OrgAdmin                     → null (no filter, full quyền)
   *   Manager/Staff chưa có row    → []   (deny hoàn toàn)
   *   Manager/Staff có row         → [ids]
   *
   * Dùng cho InboxService / CustomerService / ChannelService.
   */
  async getAccessibleChannelIds(actor: ActorContext): Promise<AccessibleChannelIds> {
    if (actor.role === 'orgadmin') return null;
    const rows = await this.prisma.staffChannelAccess.findMany({
      where: { userId: actor.id, tenantId: actor.tenantId },
      select: { channelId: true },
    });
    return rows.map((r) => r.channelId);
  }

  // ─── Helpers ────────────────────────────────────────────────

  /**
   * BR-02 + chống cross-tenant: query luôn kèm tenantId.
   * Luôn include role vì mọi caller đều cần `target.role.name` để check RBAC.
   */
  private async findScopedOrThrow(tenantId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
      include: { role: true },
    });
    if (!user) {
      // Không phân biệt "không tồn tại" vs "thuộc tenant khác" → tránh leak.
      throw new NotFoundException('Không tìm thấy nhân viên');
    }
    return user;
  }

  private async assertQuotaAvailable(tenantId: string): Promise<void> {
    // BR-03 — kiểm tra quota thông qua registry. Throw 403 PACKAGE_QUOTA_EXCEEDED
    // với shape chuẩn (code/message/quota) cho cả FE + mobile.
    await this.packageFeatures.assertQuota(tenantId, 'maxStaff');
  }

  private async assertUsernameEmailAvailable(
    tenantId: string,
    username?: string,
    email?: string,
    excludeUserId?: string,
  ): Promise<void> {
    const checks: Array<Promise<unknown>> = [];
    if (username) {
      checks.push(
        this.prisma.user
          .findFirst({
            where: { tenantId, username, NOT: excludeUserId ? { id: excludeUserId } : undefined },
            select: { id: true },
          })
          .then((u) => {
            if (u) throw new ConflictException('Username đã tồn tại trong tenant');
          }),
      );
    }
    if (email) {
      checks.push(
        this.prisma.user
          .findFirst({
            where: {
              tenantId,
              email: email.toLowerCase(),
              NOT: excludeUserId ? { id: excludeUserId } : undefined,
            },
            select: { id: true },
          })
          .then((u) => {
            if (u) throw new ConflictException('Email đã tồn tại trong tenant');
          }),
      );
    }
    await Promise.all(checks);
  }

  private async getRoleByName(name: 'manager' | 'staff') {
    const role = await this.prisma.role.findUnique({ where: { name } });
    if (!role) {
      throw new BadRequestException(
        `Role '${name}' chưa được seed. Hãy chạy prisma seed.`,
      );
    }
    return role;
  }

  /** BR-04 — Manager chỉ được thao tác với Staff, không với Manager. */
  private assertCanManageRole(
    actor: ActorContext,
    targetRole: 'manager' | 'staff',
  ): void {
    if (actor.role === 'orgadmin') return;
    if (actor.role === 'manager' && targetRole === 'staff') return;
    throw new ForbiddenException(
      `Role '${actor.role}' không có quyền quản lý role '${targetRole}'`,
    );
  }

  private assertCanManageTarget(
    actor: ActorContext,
    targetRole: ActorContext['role'],
    targetId: string,
  ): void {
    if (actor.id === targetId) {
      // Sửa chính mình (displayName, avatar, phone, email) được phép — service đã giới hạn
      // qua DTO không cho đổi role của chính mình.
      return;
    }
    if (actor.role === 'orgadmin') return;
    if (actor.role === 'manager' && targetRole === 'staff') return;
    throw new ForbiddenException(
      `Role '${actor.role}' không có quyền thao tác trên nhân viên role '${targetRole}'`,
    );
  }


  // ─── Permissions Management ────────────────────────────────────

  /**
   * Lấy cấu hình phân quyền chi tiết của 1 nhân viên + danh mục quyền khả dụng.
   */
  async getPermissions(actor: ActorContext, id: string) {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name;
    const customPermissions = (target as any).permissions || [];
    const effective = getEffectivePermissions(targetRole, customPermissions);

    return {
      userId: target.id,
      role: targetRole,
      displayName: target.displayName || target.username,
      permissions: customPermissions,
      effectivePermissions: effective,
      categories: PERMISSION_CATEGORIES,
      availablePermissions: ALL_PERMISSIONS,
    };
  }

  /**
   * Cập nhật danh sách quyền hạn cho 1 nhân viên.
   * - OrgAdmin có thể phân quyền cho Manager và Staff.
   * - Manager chỉ có thể phân quyền cho Staff.
   */
  async setPermissions(
    actor: ActorContext,
    id: string,
    dto: SetPermissionsDto,
  ): Promise<StaffResponseDto> {
    const target = await this.findScopedOrThrow(actor.tenantId, id);
    const targetRole = target.role.name;

    if (actor.role === 'manager' && targetRole !== 'staff') {
      throw new ForbiddenException('Quản lý chỉ có quyền phân quyền cho Nhân viên');
    }

    // Lọc chỉ giữ các permission keys hợp lệ trong hệ thống
    const validSet = new Set(ALL_PERMISSION_KEYS);
    const sanitized = (dto.permissions || []).filter((k) => validSet.has(k));

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.user.update({
        where: { id: target.id },
        data: {
          permissions: sanitized,
        },
        include: { role: true },
      });

      await tx.staffAuditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorId: actor.id,
          targetId: target.id,
          action: 'PERMISSION_CHANGE',
          meta: {
            previousPermissions: (target as any).permissions || [],
            newPermissions: sanitized,
          },
        },
      });

      return res;
    });

    this.logger.log(
      `Permissions updated for user ${target.id} by ${actor.id} (${actor.role}): [${sanitized.join(', ')}]`,
    );

    return this.attachWorkloadForOne(actor.tenantId, updated);
  }

  /** Gắn workload (số conversation/customer đang được assign) cho list users. */
  private async attachWorkload(
    tenantId: string,
    users: Array<{ id: string } & Record<string, any>>,
  ): Promise<StaffResponseDto[]> {
    if (users.length === 0) return [];
    const ids = users.map((u) => u.id);

    const [convCounts, custCounts] = await Promise.all([
      this.prisma.conversation.groupBy({
        by: ['assignedUserId'],
        where: { tenantId, assignedUserId: { in: ids }, isDeleted: false },
        _count: { _all: true },
      }),
      this.prisma.customer.groupBy({
        by: ['assignedUserId'],
        where: { tenantId, assignedUserId: { in: ids }, isDeleted: false },
        _count: { _all: true },
      }),
    ]);

    const convMap = new Map(
      convCounts
        .filter((c) => c.assignedUserId)
        .map((c) => [c.assignedUserId as string, c._count._all]),
    );
    const custMap = new Map(
      custCounts
        .filter((c) => c.assignedUserId)
        .map((c) => [c.assignedUserId as string, c._count._all]),
    );

    return users.map((u) =>
      this.toResponse(u, {
        assignedConversations: convMap.get(u.id) ?? 0,
        assignedCustomers: custMap.get(u.id) ?? 0,
      }),
    );
  }

  /**
   * Phiên bản single-user — dùng `count` thay vì `groupBy` để tránh quét toàn bảng
   * và trả về count trực tiếp. Dùng cho update/toggleActive/softDelete/restore.
   */
  private async attachWorkloadForOne(
    tenantId: string,
    user: Record<string, any>,
  ): Promise<StaffResponseDto> {
    const [convCount, custCount] = await Promise.all([
      this.prisma.conversation.count({
        where: { tenantId, assignedUserId: user.id, isDeleted: false },
      }),
      this.prisma.customer.count({
        where: { tenantId, assignedUserId: user.id, isDeleted: false },
      }),
    ]);
    return this.toResponse(user, {
      assignedConversations: convCount,
      assignedCustomers: custCount,
    });
  }

  private toResponse(
    user: any,
    workload: { assignedConversations: number; assignedCustomers: number },
  ): StaffResponseDto {
    return {
      id: user.id,
      tenantId: user.tenantId,
      username: user.username,
      email: user.email,
      phone: user.phone ?? null,
      displayName: user.displayName ?? null,
      avatarUrl: user.avatarUrl ?? null,
      role: (user.role?.name ?? 'staff') as StaffResponseDto['role'],
      isActive: !!user.isActive,
      failedLogins: user.failedLogins ?? 0,
      lockedUntil: user.lockedUntil ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      activatedAt: user.activatedAt ?? null,
      workload,
      maxConcurrentConversations: user.maxConcurrentConversations ?? null,
      permissions: user.permissions || [],
      effectivePermissions: getEffectivePermissions(user.role?.name, user.permissions),
    };
  }

  /** Sinh mật khẩu ngẫu nhiên dễ đọc, loại bỏ ký tự dễ nhầm (0/O/1/l/I). */
  private generatePassword(len: number): string {
    const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const bytes = crypto.randomBytes(len);
    let out = '';
    for (let i = 0; i < len; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }

  /** Escape các ký tự HTML đặc biệt trước khi nhúng vào template email. */
  private escapeHtml(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

import { Injectable, NotFoundException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

export interface CreateAdminUserDto {
  email: string;
  password?: string;
  displayName: string;
  phone?: string;
  tenantId: string;
  roleName: string; // orgadmin, manager, staff, superadmin
  isActive?: boolean;
}

export interface UpdateAdminUserDto {
  displayName?: string;
  phone?: string;
  roleName?: string;
  tenantId?: string;
  isActive?: boolean;
  password?: string;
}

@Injectable()
export class AdminAccountService {
  private readonly logger = new Logger(AdminAccountService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  async listUsers(
    page = 1,
    limit = 20,
    search?: string,
    roleName?: string,
    isActive?: boolean,
  ) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (roleName) {
      where.role = { name: roleName };
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          displayName: true,
          phone: true,
          isActive: true,
          createdAt: true,
          role: { select: { id: true, name: true } },
          tenant: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getUserDetail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        tenant: {
          include: {
            package: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`Không tìm thấy người dùng với ID: ${id}`);
    }

    return user;
  }

  async createUser(dto: CreateAdminUserDto, adminId: string, adminEmail?: string) {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findFirst({ where: { email: normalizedEmail } });
    if (existing) {
      throw new BadRequestException(`Email "${normalizedEmail}" đã tồn tại trong hệ thống`);
    }

    const tenant = await this.prisma.tenant.findUnique({ where: { id: dto.tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Không tìm thấy doanh nghiệp với ID: ${dto.tenantId}`);
    }

    const role = await this.prisma.role.findUnique({ where: { name: dto.roleName } });
    if (!role) {
      throw new NotFoundException(`Không tìm thấy vai trò: ${dto.roleName}`);
    }

    const rawPassword = dto.password || 'Vichat@2026';
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        username: normalizedEmail.split('@')[0],
        displayName: dto.displayName,
        phone: dto.phone || null,
        passwordHash,
        tenantId: dto.tenantId,
        roleId: role.id,
        isActive: dto.isActive ?? true,
        activatedAt: new Date(),
      },
      include: {
        role: true,
        tenant: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: user.id,
      newValue: { email: user.email, role: dto.roleName, tenantId: dto.tenantId },
    });

    return user;
  }

  async updateUser(id: string, dto: UpdateAdminUserDto, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy người dùng với ID: ${id}`);
    }

    const dataToUpdate: Record<string, unknown> = {};

    if (dto.displayName !== undefined) dataToUpdate.displayName = dto.displayName;
    if (dto.phone !== undefined) dataToUpdate.phone = dto.phone;
    if (dto.isActive !== undefined) {
      dataToUpdate.isActive = dto.isActive;
      if (dto.isActive) {
        dataToUpdate.failedLogins = 0;
        dataToUpdate.lockedUntil = null;
      }
    }

    if (dto.tenantId && dto.tenantId !== existing.tenantId) {
      const tenant = await this.prisma.tenant.findUnique({ where: { id: dto.tenantId } });
      if (!tenant) throw new NotFoundException(`Không tìm thấy doanh nghiệp: ${dto.tenantId}`);
      dataToUpdate.tenantId = dto.tenantId;
    }

    if (dto.roleName && dto.roleName !== existing.role.name) {
      const role = await this.prisma.role.findUnique({ where: { name: dto.roleName } });
      if (!role) throw new NotFoundException(`Không tìm thấy vai trò: ${dto.roleName}`);
      dataToUpdate.roleId = role.id;
    }

    if (dto.password && dto.password.trim().length >= 6) {
      dataToUpdate.passwordHash = await bcrypt.hash(dto.password.trim(), 10);
      dataToUpdate.failedLogins = 0;
      dataToUpdate.lockedUntil = null;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: dataToUpdate,
      include: {
        role: true,
        tenant: { select: { id: true, name: true, slug: true } },
      },
    });

    if (dto.isActive === false && existing.isActive) {
      // Thu hồi toàn bộ refresh token và ngắt kết nối WebSocket realtime
      await this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.inboxGateway.emitUserBlocked(id);
    }

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_USER',
      entityType: 'user',
      entityId: id,
      oldValue: { displayName: existing.displayName, role: existing.role.name, tenantId: existing.tenantId, isActive: existing.isActive },
      newValue: { displayName: updated.displayName, role: updated.role.name, tenantId: updated.tenantId, isActive: updated.isActive },
    });

    return updated;
  }

  async toggleActive(
    id: string,
    isActive: boolean,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy người dùng với ID: ${id}`);
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        isActive,
        ...(isActive ? { failedLogins: 0, lockedUntil: null } : {}),
      },
    });

    if (!isActive) {
      // 1. Thu hồi toàn bộ Refresh Token của user bị khóa
      await this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      // 2. Bỏ gán các hội thoại mở để không bị treo
      await this.prisma.conversation.updateMany({
        where: { assignedUserId: id, isDeleted: false, isLocked: false },
        data: { assignedUserId: null },
      });

      // 3. Đẩy thông báo cưỡng chế ngắt phiên qua WebSocket tới client
      await this.inboxGateway.emitUserBlocked(id);
    }

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'TOGGLE_USER_ACTIVE',
      entityType: 'user',
      entityId: id,
      oldValue: { isActive: existing.isActive },
      newValue: { isActive: updated.isActive },
    });

    return updated;
  }

  async resetPassword(
    id: string,
    newPass: string,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy người dùng với ID: ${id}`);
    }

    const passwordHash = await bcrypt.hash(newPass, 10);

    await this.prisma.user.update({
      where: { id },
      data: { passwordHash, failedLogins: 0, lockedUntil: null },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'RESET_USER_PASSWORD',
      entityType: 'user',
      entityId: id,
    });

    return { success: true, message: 'Đã đổi mật khẩu cho người dùng thành công' };
  }
}

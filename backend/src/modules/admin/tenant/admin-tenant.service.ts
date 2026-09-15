import { Injectable, NotFoundException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Package } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma.service';
import { UpdateTenantDto, ChangeTenantPackageDto, ExtendSubscriptionDto } from './dto/update-tenant.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { PackageFeaturesService } from '../../package-features/package-features.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

export interface CreateAdminTenantDto {
  name: string;
  slug: string;
  packageId?: number;
  trialDays?: number;
  ownerEmail: string;
  ownerPassword?: string;
  ownerName?: string;
  ownerPhone?: string;
}

@Injectable()
export class AdminTenantService {
  private readonly logger = new Logger(AdminTenantService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    private readonly packageFeatures: PackageFeaturesService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
  ) {}

  async listTenants(
    page = 1,
    limit = 20,
    search?: string,
    packageId?: number,
    isActive?: boolean,
  ) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (packageId !== undefined && !isNaN(packageId)) {
      where.packageId = packageId;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [items, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        include: {
          package: true,
          forcedPackage: true,
          _count: {
            select: {
              users: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getTenantDetail(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        package: true,
        forcedPackage: true,
        users: {
          select: {
            id: true,
            email: true,
            displayName: true,
            phone: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Không tìm thấy doanh nghiệp (Tenant) với ID: ${id}`);
    }

    const [channels, channelsCount, conversationsCount] = await Promise.all([
      this.prisma.channel.findMany({
        where: { tenantId: id },
        select: { id: true, name: true, platform: true, isConnected: true, avatarUrl: true, createdAt: true },
      }),
      this.prisma.channel.count({ where: { tenantId: id } }),
      this.prisma.conversation.count({ where: { tenantId: id } }),
    ]);


    return {
      ...tenant,
      channels,
      channelsCount,
      conversationsCount,
    };
  }


  async createTenant(dto: CreateAdminTenantDto, adminId: string, adminEmail?: string) {
    const normalizedSlug = dto.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    const existingTenant = await this.prisma.tenant.findFirst({
      where: { OR: [{ slug: normalizedSlug }, { name: dto.name.trim() }] },
    });

    if (existingTenant) {
      throw new BadRequestException(`Doanh nghiệp hoặc slug "${normalizedSlug}" đã tồn tại.`);
    }

    const normalizedOwnerEmail = dto.ownerEmail.toLowerCase().trim();
    const existingUser = await this.prisma.user.findFirst({ where: { email: normalizedOwnerEmail } });
    if (existingUser) {
      throw new BadRequestException(`Email chủ tài khoản "${normalizedOwnerEmail}" đã tồn tại trong hệ thống.`);
    }

    const orgAdminRole = await this.prisma.role.findUnique({ where: { name: 'orgadmin' } });
    if (!orgAdminRole) {
      throw new NotFoundException('Không tìm thấy vai trò orgadmin.');
    }

    const trialDays = dto.trialDays ?? 14;
    const trialEndsAt = new Date(Date.now() + trialDays * 86400000);
    const packageId = dto.packageId ?? 1;

    // Create tenant in transaction
    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.name.trim(),
        slug: normalizedSlug,
        packageId,
        trialEndsAt,
        isActive: true,
      },
    });

    const passwordHash = await bcrypt.hash(dto.ownerPassword || 'Vichat@2026', 10);
    const user = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        roleId: orgAdminRole.id,
        username: normalizedOwnerEmail.split('@')[0],
        email: normalizedOwnerEmail,
        displayName: dto.ownerName || dto.name.trim(),
        phone: dto.ownerPhone || null,
        passwordHash,
        isActive: true,
        activatedAt: new Date(),
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_TENANT',
      entityType: 'tenant',
      entityId: tenant.id,
      newValue: { name: tenant.name, slug: tenant.slug, ownerEmail: user.email },
    });

    return {
      tenant,
      owner: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    };
  }

  async updateTenant(
    id: string,
    dto: UpdateTenantDto & { packageId?: number; paidUntil?: string; trialEndsAt?: string },
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy doanh nghiệp (Tenant) với ID: ${id}`);
    }

    const dataToUpdate: Record<string, unknown> = {};
    if (dto.name !== undefined) dataToUpdate.name = dto.name;
    if (dto.isActive !== undefined) dataToUpdate.isActive = dto.isActive;
    if (dto.packageId !== undefined) dataToUpdate.packageId = dto.packageId;
    if (dto.paidUntil !== undefined) dataToUpdate.paidUntil = dto.paidUntil ? new Date(dto.paidUntil) : null;
    if (dto.trialEndsAt !== undefined) dataToUpdate.trialEndsAt = dto.trialEndsAt ? new Date(dto.trialEndsAt) : null;

    if (dto.forcedType !== undefined) {
      if (dto.forcedType === 'none' || dto.forcedType === null || dto.forcedType === '') {
        // Hủy ép gói -> Trả về gói gốc
        dataToUpdate.forcedPackageId = null;
        dataToUpdate.forcedType = null;
        dataToUpdate.forcedUntil = null;
        dataToUpdate.forcedAt = null;
        dataToUpdate.forcedReason = null;
      } else {
        let targetPkgSlug = dto.forcedType;
        if (dto.forcedType === 'trial') {
          targetPkgSlug = 'pro';
        }

        let targetPkg: Package | null = null;
        if (dto.forcedPackageId) {
          targetPkg = await this.prisma.package.findUnique({ where: { id: dto.forcedPackageId } });
        }
        if (!targetPkg) {
          targetPkg = await this.prisma.package.findFirst({
            where: { slug: targetPkgSlug, isActive: true },
          });
        }
        if (!targetPkg) {
          throw new BadRequestException(`Không tìm thấy gói cước tương ứng cho: ${dto.forcedType}`);
        }

        dataToUpdate.forcedPackageId = targetPkg.id;
        dataToUpdate.forcedType = dto.forcedType;
        dataToUpdate.forcedAt = new Date();
        if (dto.forcedReason !== undefined) dataToUpdate.forcedReason = dto.forcedReason;

        if (dto.forcedDays !== undefined && dto.forcedDays !== null) {
          if (dto.forcedDays === 0) {
            // 0 = Vĩnh viễn (100 năm)
            dataToUpdate.forcedUntil = new Date(Date.now() + 100 * 365 * 86400000);
          } else {
            dataToUpdate.forcedUntil = new Date(Date.now() + dto.forcedDays * 86400000);
          }
        } else if (dto.forcedUntil) {
          dataToUpdate.forcedUntil = new Date(dto.forcedUntil);
        } else {
          dataToUpdate.forcedUntil = new Date(Date.now() + 14 * 86400000);
        }
      }
    } else if (dto.forcedUntil !== undefined) {
      dataToUpdate.forcedUntil = dto.forcedUntil ? new Date(dto.forcedUntil) : null;
    }

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: dataToUpdate,
      include: { package: true, forcedPackage: true },
    });

    if (dataToUpdate.isActive === false && existing.isActive) {
      // Khi khóa doanh nghiệp, thu hồi toàn bộ refresh tokens của tất cả user trong tenant
      await this.prisma.refreshToken.updateMany({
        where: { user: { tenantId: id }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.inboxGateway.emitTenantBlocked(id);
    }

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: dto.forcedType !== undefined ? 'OVERRIDE_TENANT_PACKAGE' : 'UPDATE_TENANT',
      entityType: 'tenant',
      entityId: id,
      oldValue: {
        name: existing.name,
        isActive: existing.isActive,
        packageId: existing.packageId,
        forcedPackageId: existing.forcedPackageId,
        forcedType: existing.forcedType,
        forcedUntil: existing.forcedUntil,
      },
      newValue: {
        name: updated.name,
        isActive: updated.isActive,
        packageId: updated.packageId,
        forcedPackageId: updated.forcedPackageId,
        forcedType: updated.forcedType,
        forcedUntil: updated.forcedUntil,
      },
    });

    // Nếu admin vừa đổi package / paidUntil / trialEndsAt / forced / isActive → drop cache
    // feature/quota cho tenant này.
    const packageChanged =
      dataToUpdate.packageId !== undefined ||
      dataToUpdate.paidUntil !== undefined ||
      dataToUpdate.trialEndsAt !== undefined ||
      dataToUpdate.forcedPackageId !== undefined ||
      dataToUpdate.forcedType !== undefined ||
      dataToUpdate.forcedUntil !== undefined ||
      dataToUpdate.isActive !== undefined;
    if (packageChanged) {
      this.packageFeatures.invalidateTenant(id);
    }

    return updated;
  }

  async changePackage(
    id: string,
    dto: ChangeTenantPackageDto,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.tenant.findUnique({
      where: { id },
      include: { package: true },
    });

    if (!existing) {
      throw new NotFoundException(`Không tìm thấy doanh nghiệp (Tenant) với ID: ${id}`);
    }

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: {
        ...(dto.packageId !== undefined ? { packageId: dto.packageId } : {}),
        ...(dto.paidUntil ? { paidUntil: new Date(dto.paidUntil) } : {}),
        ...(dto.trialEndsAt ? { trialEndsAt: new Date(dto.trialEndsAt) } : {}),
      },
      include: { package: true },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CHANGE_TENANT_PACKAGE',
      entityType: 'tenant',
      entityId: id,
      oldValue: {
        packageId: existing.packageId,
        paidUntil: existing.paidUntil,
      },
      newValue: {
        packageId: updated.packageId,
        paidUntil: updated.paidUntil,
      },
    });

    // Tenant vừa đổi package / paidUntil → cache phải drop ngay để shop FE
    // thấy featureFlags mới từ request tiếp theo.
    this.packageFeatures.invalidateTenant(id);

    return updated;
  }

  async extendSubscription(
    id: string,
    dto: ExtendSubscriptionDto,
    adminId: string,
    adminEmail?: string,
  ) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Không tìm thấy doanh nghiệp (Tenant) với ID: ${id}`);
    }

    const months = dto.months && dto.months > 0 ? dto.months : 1;
    const currentPaidUntil = tenant.paidUntil ? new Date(tenant.paidUntil) : new Date();
    
    // If current expiry is in the past, start from now
    const baseDate = currentPaidUntil > new Date() ? currentPaidUntil : new Date();
    baseDate.setMonth(baseDate.getMonth() + months);

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: {
        paidUntil: baseDate,
        isActive: true,
      },
      include: { package: true },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'EXTEND_SUBSCRIPTION',
      entityType: 'tenant',
      entityId: id,
      oldValue: { paidUntil: tenant.paidUntil },
      newValue: { paidUntil: updated.paidUntil, extendedMonths: months },
    });

    // Extend paidUntil → đặc biệt nếu paidUntil trước đó đã hết hạn, cache
    // đang fall back về free pkg. Sau khi extend, phải drop cache để load lại
    // đúng package đã trả phí.
    this.packageFeatures.invalidateTenant(id);

    return updated;
  }
}

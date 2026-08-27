import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { CreateBannerDto, UpdateBannerDto } from './dto/create-banner.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

@Injectable()
export class AdminBannerService {
  private readonly logger = new Logger(AdminBannerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  async listBanners(page = 1, limit = 20, position?: string, isActive?: boolean) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (position) {
      where.position = position;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [items, total] = await Promise.all([
      this.prisma.adminBanner.findMany({
        where,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.adminBanner.count({ where }),
    ]);

    return {
      items: items.map((b) => ({
        ...b,
        ctr: b.impressions > 0 ? Number(((b.clicks / b.impressions) * 100).toFixed(2)) : 0,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBanner(id: string) {
    const banner = await this.prisma.adminBanner.findUnique({ where: { id } });
    if (!banner) {
      throw new NotFoundException(`Không tìm thấy Banner với ID: ${id}`);
    }
    return {
      ...banner,
      ctr: banner.impressions > 0 ? Number(((banner.clicks / banner.impressions) * 100).toFixed(2)) : 0,
    };
  }

  async createBanner(
    dto: CreateBannerDto & {
      fallbackImageUrl?: string;
      displayTimeRange?: string;
      daysOfWeek?: number[];
    },
    adminId: string,
    adminEmail?: string,
  ) {
    const banner = await this.prisma.adminBanner.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        imageUrl: dto.imageUrl,
        fallbackImageUrl: dto.fallbackImageUrl ?? null,
        linkUrl: dto.linkUrl ?? null,
        position: dto.position ?? 'dashboard_top',
        targetAudience: dto.targetAudience ?? 'all',
        targetTenantIds: dto.targetTenantIds ?? [],
        priority: dto.priority ?? 0,
        isActive: dto.isActive ?? true,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        displayTimeRange: dto.displayTimeRange ?? null,
        daysOfWeek: dto.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6],
        createdBy: adminId,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_BANNER',
      entityType: 'banner',
      entityId: banner.id,
      newValue: banner as unknown as Record<string, unknown>,
    });

    return banner;
  }

  async updateBanner(
    id: string,
    dto: UpdateBannerDto & {
      fallbackImageUrl?: string;
      displayTimeRange?: string;
      daysOfWeek?: number[];
    },
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.adminBanner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy Banner với ID: ${id}`);
    }

    const updated = await this.prisma.adminBanner.update({
      where: { id },
      data: {
        ...(dto.title ? { title: dto.title } : {}),
        description: dto.description !== undefined ? dto.description : existing.description,
        ...(dto.imageUrl ? { imageUrl: dto.imageUrl } : {}),
        fallbackImageUrl: dto.fallbackImageUrl !== undefined ? dto.fallbackImageUrl : existing.fallbackImageUrl,
        linkUrl: dto.linkUrl !== undefined ? dto.linkUrl : existing.linkUrl,
        ...(dto.position ? { position: dto.position } : {}),
        ...(dto.targetAudience ? { targetAudience: dto.targetAudience } : {}),
        ...(dto.targetTenantIds ? { targetTenantIds: dto.targetTenantIds } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        startDate: dto.startDate ? new Date(dto.startDate) : existing.startDate,
        endDate: dto.endDate ? new Date(dto.endDate) : existing.endDate,
        displayTimeRange: dto.displayTimeRange !== undefined ? dto.displayTimeRange : existing.displayTimeRange,
        daysOfWeek: dto.daysOfWeek !== undefined ? dto.daysOfWeek : existing.daysOfWeek,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_BANNER',
      entityType: 'banner',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async deleteBanner(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.adminBanner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy Banner với ID: ${id}`);
    }

    await this.prisma.adminBanner.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_BANNER',
      entityType: 'banner',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa banner thành công' };
  }

  // ── Client Facing Resolution ──
  async getActiveBanners(position = 'dashboard_top', tenantId?: string, packageName?: string) {
    const now = new Date();
    const currentDay = now.getDay();
    const currentHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const banners = await this.prisma.adminBanner.findMany({
      where: {
        isActive: true,
        position,
        OR: [
          { startDate: null },
          { startDate: { lte: now } },
        ],
        AND: [
          {
            OR: [
              { endDate: null },
              { endDate: { gte: now } },
            ],
          },
        ],
      },
      orderBy: { priority: 'desc' },
    });

    // Filter by audience logic & schedule timeframe
    return banners
      .filter((b) => {
        // Day of week check
        if (b.daysOfWeek && b.daysOfWeek.length > 0 && !b.daysOfWeek.includes(currentDay)) {
          return false;
        }

        // Time range check e.g. "08:00-22:00"
        if (b.displayTimeRange && b.displayTimeRange.includes('-')) {
          const [start, end] = b.displayTimeRange.split('-');
          if (start && end && (currentHourMin < start || currentHourMin > end)) {
            return false;
          }
        }

        // Audience target check
        if (b.targetAudience === 'all') return true;
        if (b.targetAudience === 'free_only' && packageName === 'free') return true;
        if (b.targetAudience === 'pro_only' && packageName === 'pro') return true;
        if (b.targetAudience === 'enterprise_only' && packageName === 'enterprise') return true;
        if (b.targetAudience === 'specific_tenants' && tenantId && b.targetTenantIds.includes(tenantId)) {
          return true;
        }
        return false;
      })
      .map((b) => {
        // If expired or not matched but has fallback, can handle on client
        return b;
      });
  }

  async recordImpression(bannerId: string) {
    try {
      await this.prisma.adminBanner.update({
        where: { id: bannerId },
        data: { impressions: { increment: 1 } },
      });
    } catch {
      // Ignore not found for analytics pings
    }
  }

  async recordClick(bannerId: string) {
    try {
      await this.prisma.adminBanner.update({
        where: { id: bannerId },
        data: { clicks: { increment: 1 } },
      });
    } catch {
      // Ignore not found for analytics pings
    }
  }
}

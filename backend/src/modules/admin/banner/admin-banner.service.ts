import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { CreateBannerDto, UpdateBannerDto } from './dto/create-banner.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { R2Service } from '../../../infra/r2.service';

@Injectable()
export class AdminBannerService {
  private readonly logger = new Logger(AdminBannerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    private readonly r2Service: R2Service,
  ) {}

  async listBanners(page = 1, limit = 50, position?: string, isActive?: boolean) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (position && position !== 'all') {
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
    dto: CreateBannerDto,
    adminId: string,
    adminEmail?: string,
  ) {
    const banner = await this.prisma.adminBanner.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        type: dto.type ?? 'image_gif',
        imageUrl: dto.imageUrl ?? null,
        fallbackImageUrl: dto.fallbackImageUrl ?? null,
        sliderImages: dto.sliderImages !== undefined ? (dto.sliderImages as any) : null,
        sliderInterval: dto.sliderInterval ?? 4,
        marqueeText: dto.marqueeText ?? null,
        marqueeSpeed: dto.marqueeSpeed ?? 25,
        backgroundColor: dto.backgroundColor ?? '#1E1B4B',
        textColor: dto.textColor ?? '#FFFFFF',
        ctaText: dto.ctaText ?? null,
        ctaLink: dto.ctaLink ?? null,
        linkUrl: dto.linkUrl ?? null,
        position: dto.position ?? 'dashboard_inline',
        targetAudience: dto.targetAudience ?? 'all',
        targetTenantIds: dto.targetTenantIds ?? [],
        priority: dto.priority ?? 0,
        isActive: dto.isActive ?? true,
        closeable: dto.closeable ?? true,
        autoCloseSeconds: dto.autoCloseSeconds ?? 0,
        appearanceDelaySeconds: dto.appearanceDelaySeconds !== undefined ? dto.appearanceDelaySeconds : 1,
        dismissPolicy: dto.dismissPolicy ?? 'always_reload',
        dismissCooldownMinutes: dto.dismissCooldownMinutes ?? 1440,
        targetPagesMode: dto.targetPagesMode ?? 'all',
        targetUrls: dto.targetUrls ?? [],
        modalLayout: dto.modalLayout ?? 'standard_card',
        modalSize: dto.modalSize ?? 'standard',
        imageFit: dto.imageFit ?? 'contain',
        mobileLayout: dto.mobileLayout ?? 'responsive_card',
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
    dto: UpdateBannerDto,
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
        title: dto.title ?? existing.title,
        description: dto.description !== undefined ? dto.description : existing.description,
        type: dto.type ?? existing.type,
        imageUrl: dto.imageUrl !== undefined ? dto.imageUrl : existing.imageUrl,
        fallbackImageUrl: dto.fallbackImageUrl !== undefined ? dto.fallbackImageUrl : existing.fallbackImageUrl,
        sliderImages: dto.sliderImages !== undefined ? (dto.sliderImages as any) : existing.sliderImages,
        sliderInterval: dto.sliderInterval !== undefined ? dto.sliderInterval : existing.sliderInterval,
        marqueeText: dto.marqueeText !== undefined ? dto.marqueeText : existing.marqueeText,
        marqueeSpeed: dto.marqueeSpeed !== undefined ? dto.marqueeSpeed : existing.marqueeSpeed,
        backgroundColor: dto.backgroundColor !== undefined ? dto.backgroundColor : existing.backgroundColor,
        textColor: dto.textColor !== undefined ? dto.textColor : existing.textColor,
        ctaText: dto.ctaText !== undefined ? dto.ctaText : existing.ctaText,
        ctaLink: dto.ctaLink !== undefined ? dto.ctaLink : existing.ctaLink,
        linkUrl: dto.linkUrl !== undefined ? dto.linkUrl : existing.linkUrl,
        position: dto.position ?? existing.position,
        targetAudience: dto.targetAudience ?? existing.targetAudience,
        targetTenantIds: dto.targetTenantIds !== undefined ? dto.targetTenantIds : existing.targetTenantIds,
        priority: dto.priority !== undefined ? dto.priority : existing.priority,
        isActive: dto.isActive !== undefined ? dto.isActive : existing.isActive,
        closeable: dto.closeable !== undefined ? dto.closeable : existing.closeable,
        autoCloseSeconds: dto.autoCloseSeconds !== undefined ? dto.autoCloseSeconds : existing.autoCloseSeconds,
        appearanceDelaySeconds: dto.appearanceDelaySeconds !== undefined ? dto.appearanceDelaySeconds : existing.appearanceDelaySeconds,
        dismissPolicy: dto.dismissPolicy ?? existing.dismissPolicy,
        dismissCooldownMinutes: dto.dismissCooldownMinutes !== undefined ? dto.dismissCooldownMinutes : existing.dismissCooldownMinutes,
        targetPagesMode: dto.targetPagesMode ?? existing.targetPagesMode,
        targetUrls: dto.targetUrls !== undefined ? dto.targetUrls : existing.targetUrls,
        modalLayout: dto.modalLayout !== undefined ? dto.modalLayout : existing.modalLayout,
        modalSize: dto.modalSize !== undefined ? dto.modalSize : existing.modalSize,
        imageFit: dto.imageFit !== undefined ? dto.imageFit : existing.imageFit,
        mobileLayout: dto.mobileLayout !== undefined ? dto.mobileLayout : existing.mobileLayout,
        startDate: dto.startDate !== undefined ? (dto.startDate && dto.startDate.trim() !== '' ? new Date(dto.startDate) : null) : existing.startDate,
        endDate: dto.endDate !== undefined ? (dto.endDate && dto.endDate.trim() !== '' ? new Date(dto.endDate) : null) : existing.endDate,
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

  async toggleBanner(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.adminBanner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy Banner với ID: ${id}`);
    }

    const updated = await this.prisma.adminBanner.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'TOGGLE_BANNER',
      entityType: 'banner',
      entityId: id,
      oldValue: { isActive: existing.isActive },
      newValue: { isActive: updated.isActive },
    });

    return updated;
  }

  /**
   * Aggregate stats toàn hệ thống, dùng cho KPI cards.
   * Tách riêng khỏi listBanners để không bị ảnh hưởng bởi phân trang.
   */
  async getBannerStats() {
    const [total, active, agg] = await Promise.all([
      this.prisma.adminBanner.count(),
      this.prisma.adminBanner.count({ where: { isActive: true } }),
      this.prisma.adminBanner.aggregate({
        _sum: { impressions: true, clicks: true },
      }),
    ]);

    const impressions = agg._sum.impressions ?? 0;
    const clicks = agg._sum.clicks ?? 0;

    return {
      total,
      active,
      impressions,
      clicks,
      ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
    };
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

    // Tự động dọn dẹp file ảnh trên Cloudflare R2 để tránh lãng phí dung lượng
    if (existing.imageUrl && existing.imageUrl.includes('banners/')) {
      await this.deleteBannerImage(existing.imageUrl).catch((err) =>
        this.logger.warn(`Failed to cleanup banner imageUrl on R2: ${err.message}`),
      );
    }
    if (existing.fallbackImageUrl && existing.fallbackImageUrl.includes('banners/')) {
      await this.deleteBannerImage(existing.fallbackImageUrl).catch((err) =>
        this.logger.warn(`Failed to cleanup banner fallbackImageUrl on R2: ${err.message}`),
      );
    }
    if (existing.sliderImages && Array.isArray(existing.sliderImages)) {
      for (const slide of existing.sliderImages as Array<Record<string, unknown>>) {
        if (typeof slide?.imageUrl === 'string' && slide.imageUrl.includes('banners/')) {
          await this.deleteBannerImage(slide.imageUrl).catch((err) =>
            this.logger.warn(`Failed to cleanup banner slide image on R2: ${err.message}`),
          );
        }
      }
    }

    return { success: true, message: 'Đã xóa banner thành công' };
  }

  /**
   * Upload file ảnh banner lên Cloudflare R2
   */
  async uploadBannerImage(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<{ url: string; key: string }> {
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `banners/${timestamp}_${cleanFileName}`;

    const url = await this.r2Service.uploadFile(key, fileBuffer, mimeType);
    this.logger.log(`Uploaded banner image to Cloudflare R2: ${key} -> ${url}`);
    return { url, key };
  }

  /**
   * Xóa file ảnh banner khỏi Cloudflare R2
   */
  async deleteBannerImage(keyOrUrl: string): Promise<{ success: boolean; key: string }> {
    if (!keyOrUrl) {
      return { success: false, key: '' };
    }

    let key = keyOrUrl;
    if (key.includes('banners/')) {
      key = key.substring(key.indexOf('banners/'));
    }
    if (key.includes('?')) {
      key = key.split('?')[0];
    }

    const success = await this.r2Service.deleteFile(key);
    this.logger.log(`Deleted banner image from Cloudflare R2: ${key}, success=${success}`);
    return { success, key };
  }

  // ── Client Facing Resolution ──
  async getActiveBanners(position = 'top_header', tenantId?: string, packageName?: string, pathname?: string) {
    const now = new Date();
    const currentDay = now.getDay();
    const currentHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // Normalize positions
    const positionAliases: Record<string, string[]> = {
      top_header: ['top_header'],
      popup_modal: ['popup_modal', 'popup'],
      dashboard_inline: ['dashboard_inline', 'dashboard_top'],
      login: ['login'],
      landing: ['landing'],
    };

    const targetPositions = positionAliases[position] || [position];

    const banners = await this.prisma.adminBanner.findMany({
      where: {
        isActive: true,
        position: { in: targetPositions },
        OR: [{ startDate: null }, { startDate: { lte: now } }],
        AND: [
          {
            OR: [{ endDate: null }, { endDate: { gte: now } }],
          },
        ],
      },
      orderBy: { priority: 'desc' },
    });

    // Filter by audience, schedule timeframe, and target pages/URLs
    return banners.filter((b) => {
      // 1. Day of week check
      if (b.daysOfWeek && b.daysOfWeek.length > 0 && !b.daysOfWeek.includes(currentDay)) {
        return false;
      }

      // 2. Time range check e.g. "08:00-22:00", "08:00-00:00", "22:00-06:00"
      if (b.displayTimeRange && b.displayTimeRange.includes('-')) {
        let [rawStart, rawEnd] = b.displayTimeRange.split('-');
        const start = rawStart?.trim();
        let end = rawEnd?.trim();

        if (start && end) {
          // Normalize midnight end marker
          if (end === '00:00' || end === '24:00') {
            end = '23:59';
          }

          if (start <= end) {
            // Standard daytime interval (e.g. 08:00 - 22:00 or 08:00 - 23:59)
            if (currentHourMin < start || currentHourMin > end) {
              return false;
            }
          } else {
            // Overnight / Cross-midnight interval (e.g. 22:00 - 06:00)
            if (currentHourMin < start && currentHourMin > end) {
              return false;
            }
          }
        }
      }

      // 3. Audience target check
      if (b.targetAudience === 'free_only' && packageName !== 'free') return false;
      if (b.targetAudience === 'pro_only' && packageName !== 'pro') return false;
      if (b.targetAudience === 'enterprise_only' && packageName !== 'enterprise') return false;
      if (b.targetAudience === 'specific_tenants' && (!tenantId || !b.targetTenantIds.includes(tenantId))) {
        return false;
      }

      // 4. Target Pages / URL check
      if (pathname) {
        const cleanPath = pathname.split('?')[0].replace(/\/$/, '') || '/';
        const mode = b.targetPagesMode || 'all';

        if (mode === 'landing_only') {
          if (cleanPath !== '/') return false;
        } else if (mode === 'dashboard_all') {
          if (!cleanPath.startsWith('/dashboard')) return false;
        } else if (mode === 'auth_pages') {
          const isAuth = ['/login', '/register', '/forgot-password', '/activate'].some((p) =>
            cleanPath.startsWith(p),
          );
          if (!isAuth) return false;
        } else if (mode === 'specific_urls') {
          if (b.targetUrls && b.targetUrls.length > 0) {
            const isMatched = b.targetUrls.some((u) => {
              const cleanU = u.trim().replace(/\/$/, '') || '/';
              if (cleanU.endsWith('/*')) {
                const prefix = cleanU.replace('/*', '');
                return cleanPath.startsWith(prefix);
              }
              return cleanPath === cleanU;
            });
            if (!isMatched) return false;
          }
        }
      }

      return true;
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

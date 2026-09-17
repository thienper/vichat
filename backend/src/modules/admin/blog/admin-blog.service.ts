import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { R2Service } from '../../../infra/r2.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { QueryBlogDto } from './dto/query-blog.dto';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';

@Injectable()
export class AdminBlogService {
  private readonly logger = new Logger(AdminBlogService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
    private readonly r2Service: R2Service,
  ) {}

  /**
   * Chuyển đổi chuỗi tiếng Việt thành slug thân thiện URL
   */
  generateSlug(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  /**
   * Tạo slug duy nhất trong database
   */
  async generateUniqueSlug(title: string, currentBlogId?: string): Promise<string> {
    const baseSlug = this.generateSlug(title) || 'bai-viet';
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.blog.findUnique({
        where: { slug },
      });

      if (!existing || (currentBlogId && existing.id === currentBlogId)) {
        return slug;
      }

      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }

  /**
   * Tính toán thời gian đọc dựa trên số từ trong nội dung
   */
  calculateReadTime(content: string): string {
    const plainText = content.replace(/<[^>]+>/g, ' ').trim();
    const words = plainText.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} phút đọc`;
  }

  /**
   * Danh sách bài viết phân trang và tìm kiếm cho Admin
   */
  async listBlogs(query: QueryBlogDto) {
    const page = resolvePage(query.page);
    const limit = resolveLimit(query.limit, 20);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (query.status && query.status !== 'all') {
      where.status = query.status;
    }

    if (query.category && query.category !== 'all') {
      where.category = query.category;
    }

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { summary: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
        { authorName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.blog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.blog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Thống kê toàn bộ blog cho SuperAdmin
   */
  async getBlogStats() {
    const [total, published, drafts, agg] = await Promise.all([
      this.prisma.blog.count(),
      this.prisma.blog.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.blog.count({ where: { status: 'DRAFT' } }),
      this.prisma.blog.aggregate({
        _sum: { views: true },
      }),
    ]);

    return {
      total,
      published,
      drafts,
      totalViews: agg._sum.views ?? 0,
    };
  }

  /**
   * Lấy chi tiết bài viết
   */
  async getBlog(id: string) {
    const blog = await this.prisma.blog.findUnique({
      where: { id },
    });

    if (!blog) {
      throw new NotFoundException(`Không tìm thấy bài viết với ID: ${id}`);
    }

    return blog;
  }

  /**
   * Tạo bài viết mới
   */
  async createBlog(dto: CreateBlogDto, adminId: string, adminEmail?: string) {
    const slug = dto.slug && dto.slug.trim()
      ? await this.generateUniqueSlug(dto.slug)
      : await this.generateUniqueSlug(dto.title);

    const readTime = dto.readTime || this.calculateReadTime(dto.content);
    const status = dto.status || 'DRAFT';
    const publishedAt = status === 'PUBLISHED' ? new Date() : null;

    let authorName = dto.authorName?.trim();
    let authorAvatar = dto.authorAvatar?.trim() || null;

    if (this.prisma.user && adminId && (!authorName || !authorAvatar)) {
      try {
        const adminUser = await this.prisma.user.findUnique({
          where: { id: adminId },
        });
        if (adminUser) {
          if (!authorName) {
            authorName = adminUser.displayName || adminUser.username || 'ViChat Admin';
          }
          if (!authorAvatar && adminUser.avatarUrl) {
            authorAvatar = adminUser.avatarUrl;
          }
        }
      } catch (err: unknown) {
        this.logger.warn(`Could not resolve admin user profile: ${err}`);
      }
    }

    authorName = authorName || 'ViChat Team';

    const blog = await this.prisma.blog.create({
      data: {
        title: dto.title.trim(),
        slug,
        summary: dto.summary?.trim() || null,
        content: dto.content,
        thumbnail: dto.thumbnail?.trim() || null,
        thumbnailKey: dto.thumbnailKey?.trim() || null,
        category: dto.category?.trim() || 'general',
        categoryLabel: dto.categoryLabel?.trim() || null,
        categoryColor: dto.categoryColor?.trim() || null,
        authorName,
        authorAvatar: authorAvatar || null,
        status,
        readTime,
        isFeatured: dto.isFeatured ?? false,
        tags: dto.tags || [],
        publishedAt,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_BLOG',
      entityType: 'blog',
      entityId: blog.id,
      newValue: {
        title: blog.title,
        slug: blog.slug,
        status: blog.status,
        category: blog.category,
      },
    });

    this.logger.log(`Created new blog post: [${blog.id}] "${blog.title}" by admin ${adminEmail || adminId}`);
    return blog;
  }

  /**
   * Cập nhật bài viết
   */
  async updateBlog(id: string, dto: UpdateBlogDto, adminId: string, adminEmail?: string) {
    const existing = await this.getBlog(id);

    let slug = existing.slug;
    if (dto.slug && dto.slug.trim() && dto.slug !== existing.slug) {
      slug = await this.generateUniqueSlug(dto.slug, id);
    } else if (dto.title && dto.title.trim() !== existing.title && !dto.slug) {
      slug = await this.generateUniqueSlug(dto.title, id);
    }

    const content = dto.content !== undefined ? dto.content : existing.content;
    const readTime = dto.readTime || (dto.content ? this.calculateReadTime(content) : existing.readTime);

    let publishedAt = existing.publishedAt;
    if (dto.status === 'PUBLISHED' && !existing.publishedAt) {
      publishedAt = new Date();
    } else if (dto.status === 'DRAFT') {
      // Giữ hoặc xóa tùy nhu cầu; thông thường giữ nguyên ngày hoặc null
    }

    const updated = await this.prisma.blog.update({
      where: { id },
      data: {
        ...(dto.title ? { title: dto.title.trim() } : {}),
        slug,
        ...(dto.summary !== undefined ? { summary: dto.summary?.trim() || null } : {}),
        ...(dto.content !== undefined ? { content: dto.content } : {}),
        ...(dto.thumbnail !== undefined ? { thumbnail: dto.thumbnail?.trim() || null } : {}),
        ...(dto.thumbnailKey !== undefined ? { thumbnailKey: dto.thumbnailKey?.trim() || null } : {}),
        ...(dto.category ? { category: dto.category.trim() } : {}),
        ...(dto.categoryLabel !== undefined ? { categoryLabel: dto.categoryLabel?.trim() || null } : {}),
        ...(dto.categoryColor !== undefined ? { categoryColor: dto.categoryColor?.trim() || null } : {}),
        ...(dto.authorName ? { authorName: dto.authorName.trim() } : {}),
        ...(dto.authorAvatar !== undefined ? { authorAvatar: dto.authorAvatar?.trim() || null } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        readTime,
        ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
        publishedAt,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_BLOG',
      entityType: 'blog',
      entityId: id,
      oldValue: {
        title: existing.title,
        status: existing.status,
        category: existing.category,
      },
      newValue: {
        title: updated.title,
        status: updated.status,
        category: updated.category,
      },
    });

    return updated;
  }

  /**
   * Đổi nhanh trạng thái bài viết
   */
  async updateStatus(id: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED', adminId: string, adminEmail?: string) {
    const existing = await this.getBlog(id);

    const publishedAt =
      status === 'PUBLISHED' && !existing.publishedAt ? new Date() : existing.publishedAt;

    const updated = await this.prisma.blog.update({
      where: { id },
      data: {
        status,
        publishedAt,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_BLOG_STATUS',
      entityType: 'blog',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: updated.status },
    });

    return updated;
  }

  /**
   * Xóa bài viết và dọn dẹp ảnh liên quan
   */
  async deleteBlog(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.getBlog(id);

    await this.prisma.blog.delete({
      where: { id },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_BLOG',
      entityType: 'blog',
      entityId: id,
      oldValue: {
        title: existing.title,
        slug: existing.slug,
        status: existing.status,
      },
    });

    // Dọn dẹp thumbnail trên R2 nếu có
    if (existing.thumbnailKey) {
      await this.r2Service.deleteFile(existing.thumbnailKey).catch((err) =>
        this.logger.warn(`Failed to delete blog thumbnail from R2: ${err.message}`),
      );
    }

    return { success: true, message: 'Đã xóa bài viết thành công' };
  }

  /**
   * Upload ảnh thumbnail hoặc ảnh bài viết lên Cloudflare R2
   */
  async uploadBlogImage(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    folder: 'thumbnails' | 'content' = 'thumbnails',
  ): Promise<{ url: string; key: string }> {
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `blogs/${folder}/${timestamp}_${cleanFileName}`;

    const url = await this.r2Service.uploadFile(key, fileBuffer, mimeType);
    this.logger.log(`Uploaded blog image to Cloudflare R2: ${key} -> ${url}`);
    return { url, key };
  }
}

import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { resolvePage, resolveLimit } from '../../shared/utils/pagination.util';

@Injectable()
export class ArticleService {
  private readonly logger = new Logger(ArticleService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lấy danh sách bài viết công khai đã xuất bản
   */
  async getPublishedArticles(options: {
    page?: string;
    limit?: string;
    category?: string;
    search?: string;
    featured?: boolean;
  }) {
    const page = resolvePage(options.page);
    const limit = resolveLimit(options.limit, 12);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      status: 'PUBLISHED',
    };

    if (options.category && options.category !== 'all') {
      where.category = options.category;
    }

    if (options.featured !== undefined) {
      where.isFeatured = options.featured;
    }

    if (options.search && options.search.trim()) {
      const term = options.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { summary: { contains: term, mode: 'insensitive' } },
        { authorName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.blog.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          summary: true,
          thumbnail: true,
          category: true,
          categoryLabel: true,
          categoryColor: true,
          authorName: true,
          authorAvatar: true,
          readTime: true,
          views: true,
          isFeatured: true,
          tags: true,
          publishedAt: true,
          createdAt: true,
        },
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
   * Lấy chi tiết bài viết công khai theo slug và tăng view
   */
  async getArticleBySlug(slug: string) {
    const article = await this.prisma.blog.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
    });

    if (!article) {
      throw new NotFoundException(`Không tìm thấy bài viết với đường dẫn: ${slug}`);
    }

    // Tăng lượt xem bất đồng bộ không làm chậm response
    this.prisma.blog
      .update({
        where: { id: article.id },
        data: { views: { increment: 1 } },
      })
      .catch((err) =>
        this.logger.warn(`Failed to increment views for blog ${article.id}: ${err.message}`),
      );

    // Lấy bài viết liên quan trong cùng danh mục
    const related = await this.prisma.blog.findMany({
      where: {
        status: 'PUBLISHED',
        id: { not: article.id },
        category: article.category,
      },
      orderBy: { publishedAt: 'desc' },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        summary: true,
        thumbnail: true,
        category: true,
        categoryLabel: true,
        categoryColor: true,
        readTime: true,
        publishedAt: true,
      },
    });

    return {
      ...article,
      views: article.views + 1,
      related,
    };
  }

  /**
   * Lấy danh sách các danh mục có bài viết kèm số lượng
   */
  async getCategories() {
    const articles = await this.prisma.blog.findMany({
      where: { status: 'PUBLISHED' },
      select: {
        category: true,
        categoryLabel: true,
        categoryColor: true,
      },
    });

    const categoryMap = new Map<string, { key: string; label: string; color: string; count: number }>();

    for (const a of articles) {
      const existing = categoryMap.get(a.category);
      if (existing) {
        existing.count++;
      } else {
        categoryMap.set(a.category, {
          key: a.category,
          label: a.categoryLabel || a.category,
          color: a.categoryColor || 'primary',
          count: 1,
        });
      }
    }

    return Array.from(categoryMap.values());
  }
}

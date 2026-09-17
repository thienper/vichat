import { Test, TestingModule } from '@nestjs/testing';
import { ArticleService } from '../article.service';
import { PrismaService } from '../../../infra/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('ArticleService', () => {
  let service: ArticleService;
  let prisma: {
    blog: {
      findMany: jest.Mock;
      count: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      blog: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticleService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ArticleService>(ArticleService);
  });

  describe('getPublishedArticles', () => {
    it('should return published articles with pagination', async () => {
      const mockArticles = [
        { id: '1', title: 'Article 1', slug: 'article-1', category: 'ai' },
      ];
      prisma.blog.findMany.mockResolvedValue(mockArticles);
      prisma.blog.count.mockResolvedValue(1);

      const res = await service.getPublishedArticles({ page: '1', limit: '10' });

      expect(res.items).toEqual(mockArticles);
      expect(res.total).toBe(1);
      expect(prisma.blog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'PUBLISHED' }),
        }),
      );
    });
  });

  describe('getArticleBySlug', () => {
    it('should throw NotFoundException if article not found or not published', async () => {
      prisma.blog.findFirst.mockResolvedValue(null);

      await expect(service.getArticleBySlug('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return article, increment views, and fetch related articles', async () => {
      const mockArticle = {
        id: 'art-1',
        title: 'Article 1',
        slug: 'article-1',
        category: 'ai',
        views: 10,
      };
      prisma.blog.findFirst.mockResolvedValue(mockArticle);
      prisma.blog.findMany.mockResolvedValue([]);

      const res = await service.getArticleBySlug('article-1');

      expect(res.id).toBe('art-1');
      expect(res.views).toBe(11);
      expect(res.related).toEqual([]);
      expect(prisma.blog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'art-1' },
          data: { views: { increment: 1 } },
        }),
      );
    });
  });

  describe('getCategories', () => {
    it('should aggregate unique categories and counts', async () => {
      prisma.blog.findMany.mockResolvedValue([
        { category: 'ai', categoryLabel: 'Trí tuệ nhân tạo', categoryColor: 'indigo' },
        { category: 'ai', categoryLabel: 'Trí tuệ nhân tạo', categoryColor: 'indigo' },
        { category: 'news', categoryLabel: 'Tin tức', categoryColor: 'sky' },
      ]);

      const categories = await service.getCategories();

      expect(categories).toHaveLength(2);
      expect(categories.find((c) => c.key === 'ai')?.count).toBe(2);
      expect(categories.find((c) => c.key === 'news')?.count).toBe(1);
    });
  });
});

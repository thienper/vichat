import { Test, TestingModule } from '@nestjs/testing';
import { AdminBlogService } from '../admin-blog.service';
import { PrismaService } from '../../../../infra/prisma.service';
import { AdminAuditLogService } from '../../audit-log/admin-audit-log.service';
import { R2Service } from '../../../../infra/r2.service';
import { NotFoundException } from '@nestjs/common';

describe('AdminBlogService', () => {
  let service: AdminBlogService;
  let prisma: {
    blog: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      aggregate: jest.Mock;
    };
  };
  let auditLogService: { log: jest.Mock };
  let r2Service: { uploadFile: jest.Mock; deleteFile: jest.Mock };

  beforeEach(async () => {
    prisma = {
      blog: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        aggregate: jest.fn(),
      },
    };

    auditLogService = { log: jest.fn().mockResolvedValue(undefined) };
    r2Service = {
      uploadFile: jest.fn().mockResolvedValue('https://cdn.vichat.vn/blogs/test.png'),
      deleteFile: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBlogService,
        { provide: PrismaService, useValue: prisma },
        { provide: AdminAuditLogService, useValue: auditLogService },
        { provide: R2Service, useValue: r2Service },
      ],
    }).compile();

    service = module.get<AdminBlogService>(AdminBlogService);
  });

  describe('generateSlug', () => {
    it('should generate URL-friendly slug from Vietnamese text', () => {
      const slug = service.generateSlug('Bí kíp Tự Động Hóa Chốt Đơn 2026!');
      expect(slug).toBe('bi-kip-tu-dong-hoa-chot-don-2026');
    });

    it('should handle special characters', () => {
      const slug = service.generateSlug('ViChat @ SaaS #1 Việt Nam???');
      expect(slug).toBe('vichat-saas-1-viet-nam');
    });
  });

  describe('calculateReadTime', () => {
    it('should calculate estimated reading time based on word count', () => {
      const shortText = 'Bài viết ngắn gọn';
      expect(service.calculateReadTime(shortText)).toBe('1 phút đọc');

      const longText = new Array(500).fill('từ').join(' ');
      expect(service.calculateReadTime(longText)).toBe('3 phút đọc');
    });
  });

  describe('listBlogs', () => {
    it('should return paginated blogs with total', async () => {
      const mockBlogs = [
        { id: '1', title: 'Blog 1', slug: 'blog-1', status: 'PUBLISHED' },
      ];
      prisma.blog.findMany.mockResolvedValue(mockBlogs);
      prisma.blog.count.mockResolvedValue(1);

      const res = await service.listBlogs({ page: '1', limit: '10' });

      expect(res.items).toEqual(mockBlogs);
      expect(res.total).toBe(1);
      expect(res.totalPages).toBe(1);
      expect(prisma.blog.findMany).toHaveBeenCalled();
    });
  });

  describe('getBlogStats', () => {
    it('should aggregate statistics correctly', async () => {
      prisma.blog.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(7)  // published
        .mockResolvedValueOnce(3);  // drafts
      prisma.blog.aggregate.mockResolvedValue({ _sum: { views: 1250 } });

      const stats = await service.getBlogStats();

      expect(stats.total).toBe(10);
      expect(stats.published).toBe(7);
      expect(stats.drafts).toBe(3);
      expect(stats.totalViews).toBe(1250);
    });
  });

  describe('createBlog', () => {
    it('should create a blog post and record audit log', async () => {
      prisma.blog.findUnique.mockResolvedValue(null); // slug available
      const createdBlog = {
        id: 'new-id',
        title: 'Bài viết thử nghiệm',
        slug: 'bai-viet-thu-nghiem',
        status: 'PUBLISHED',
      };
      prisma.blog.create.mockResolvedValue(createdBlog);

      const res = await service.createBlog(
        {
          title: 'Bài viết thử nghiệm',
          content: '<p>Nội dung bài viết chi tiết</p>',
          status: 'PUBLISHED',
        },
        'admin-1',
        'admin@vichat.vn',
      );

      expect(res).toEqual(createdBlog);
      expect(auditLogService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CREATE_BLOG',
          entityId: 'new-id',
        }),
      );
    });
  });

  describe('deleteBlog', () => {
    it('should throw NotFoundException if blog does not exist', async () => {
      prisma.blog.findUnique.mockResolvedValue(null);

      await expect(service.deleteBlog('unknown-id', 'admin-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should delete blog and cleanup R2 thumbnail if key exists', async () => {
      prisma.blog.findUnique.mockResolvedValue({
        id: 'blog-1',
        title: 'Delete me',
        thumbnailKey: 'blogs/thumbnails/test.png',
      });
      prisma.blog.delete.mockResolvedValue({ id: 'blog-1' });

      const res = await service.deleteBlog('blog-1', 'admin-1', 'admin@vichat.vn');

      expect(res.success).toBe(true);
      expect(r2Service.deleteFile).toHaveBeenCalledWith('blogs/thumbnails/test.png');
      expect(prisma.blog.delete).toHaveBeenCalledWith({ where: { id: 'blog-1' } });
    });
  });
});

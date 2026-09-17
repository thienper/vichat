import { Test, TestingModule } from '@nestjs/testing';
import { AdminBlogController } from '../admin-blog.controller';
import { AdminBlogService } from '../admin-blog.service';
import { BadRequestException } from '@nestjs/common';

describe('AdminBlogController', () => {
  let controller: AdminBlogController;
  let service: {
    listBlogs: jest.Mock;
    getBlogStats: jest.Mock;
    getBlog: jest.Mock;
    createBlog: jest.Mock;
    updateBlog: jest.Mock;
    updateStatus: jest.Mock;
    deleteBlog: jest.Mock;
    uploadBlogImage: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      listBlogs: jest.fn(),
      getBlogStats: jest.fn(),
      getBlog: jest.fn(),
      createBlog: jest.fn(),
      updateBlog: jest.fn(),
      updateStatus: jest.fn(),
      deleteBlog: jest.fn(),
      uploadBlogImage: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminBlogController],
      providers: [{ provide: AdminBlogService, useValue: service }],
    }).compile();

    controller = module.get<AdminBlogController>(AdminBlogController);
  });

  it('should list blogs', async () => {
    service.listBlogs.mockResolvedValue({ items: [], total: 0 });
    const res = await controller.listBlogs({});
    expect(res.total).toBe(0);
    expect(service.listBlogs).toHaveBeenCalled();
  });

  it('should get blog stats', async () => {
    service.getBlogStats.mockResolvedValue({ total: 5, published: 3, drafts: 2, totalViews: 100 });
    const res = await controller.getBlogStats();
    expect(res.total).toBe(5);
  });

  it('should create a blog', async () => {
    service.createBlog.mockResolvedValue({ id: '1', title: 'Test' });
    const res = await controller.createBlog(
      { title: 'Test', content: 'Content' },
      { id: 'admin-1', email: 'admin@vichat.vn' },
    );
    expect(res.id).toBe('1');
    expect(service.createBlog).toHaveBeenCalled();
  });

  it('should throw BadRequestException if uploadThumbnail called without file', async () => {
    await expect(controller.uploadThumbnail(undefined as any)).rejects.toThrow(
      BadRequestException,
    );
  });
});

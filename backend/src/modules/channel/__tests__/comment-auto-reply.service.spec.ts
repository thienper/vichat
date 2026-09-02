import { Test, TestingModule } from '@nestjs/testing';
import { CommentAutoReplyService } from '../comment-auto-reply/comment-auto-reply.service';
import { PrismaService } from '../../../infra/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CommentAutoReplyService', () => {
  let service: CommentAutoReplyService;

  const mockConfig = {
    id: 'config-1',
    tenantId: 'tenant-1',
    channelId: 'channel-1',
    platform: 'instagram',
    enabled: true,
    keywords: ['giá', 'price', 'dm'],
    publicReply: 'Dạ shop chào {{name}}, check ib nha!',
    privateReply: 'Chào {{name}}! Shop gửi chi tiết ạ.',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockChannel = {
    id: 'channel-1',
    tenantId: 'tenant-1',
    platform: 'instagram',
    name: '@shop.ig',
    uid: '17841449862135609',
    encryptedToken: 'mock-token',
  };

  const mockPrismaService = {
    commentAutoReplyConfig: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    channel: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentAutoReplyService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<CommentAutoReplyService>(CommentAutoReplyService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getConfig', () => {
    it('should return config when found and tenant matches', async () => {
      mockPrismaService.commentAutoReplyConfig.findUnique.mockResolvedValue(mockConfig);

      const result = await service.getConfig('tenant-1', 'channel-1');
      expect(result).toEqual(mockConfig);
    });

    it('should throw NotFoundException if config belongs to another tenant', async () => {
      mockPrismaService.commentAutoReplyConfig.findUnique.mockResolvedValue(mockConfig);

      await expect(service.getConfig('different-tenant', 'channel-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return null if config not found', async () => {
      mockPrismaService.commentAutoReplyConfig.findUnique.mockResolvedValue(null);

      const result = await service.getConfig('tenant-1', 'channel-1');
      expect(result).toBeNull();
    });
  });

  describe('upsertConfig', () => {
    it('should throw NotFoundException if channel does not exist in tenant', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(null);

      await expect(
        service.upsertConfig('tenant-1', 'channel-1', { enabled: true }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should upsert config successfully', async () => {
      mockPrismaService.channel.findFirst.mockResolvedValue(mockChannel);
      mockPrismaService.commentAutoReplyConfig.upsert.mockResolvedValue(mockConfig);

      const result = await service.upsertConfig('tenant-1', 'channel-1', {
        enabled: true,
        keywords: ['giá'],
        publicReply: 'Dạ chào bạn',
      });

      expect(result).toEqual(mockConfig);
      expect(mockPrismaService.commentAutoReplyConfig.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { channelId: 'channel-1' },
          create: expect.objectContaining({
            tenantId: 'tenant-1',
            channelId: 'channel-1',
            platform: 'instagram',
            enabled: true,
          }),
        }),
      );
    });
  });

  describe('handleIgCommentChange', () => {
    it('should ignore comment from the channel itself', async () => {
      const change = {
        value: {
          id: 'comment-self',
          from: { id: mockChannel.uid, username: 'shop.ig' },
          text: 'Comment from myself',
        },
      };

      await service.handleIgCommentChange(mockChannel, change);
      expect(mockPrismaService.commentAutoReplyConfig.findUnique).not.toHaveBeenCalled();
    });

    it('should ignore comment if config is disabled', async () => {
      mockPrismaService.commentAutoReplyConfig.findUnique.mockResolvedValue({
        ...mockConfig,
        enabled: false,
      });

      const change = {
        value: {
          id: 'comment-123',
          from: { id: 'cust-1', username: 'customer' },
          text: 'Giá bao nhiêu shop?',
        },
      };

      await service.handleIgCommentChange(mockChannel, change);
      expect(mockPrismaService.commentAutoReplyConfig.findUnique).toHaveBeenCalledWith({
        where: { channelId: 'channel-1' },
      });
    });

    it('should ignore comment if keywords do not match', async () => {
      mockPrismaService.commentAutoReplyConfig.findUnique.mockResolvedValue(mockConfig);

      const change = {
        value: {
          id: 'comment-nomatch',
          from: { id: 'cust-1', username: 'customer' },
          text: 'Chào buổi sáng',
        },
      };

      await service.handleIgCommentChange(mockChannel, change);
      // Keywords are ['giá', 'price', 'dm'], 'Chào buổi sáng' does not match
      expect(mockPrismaService.commentAutoReplyConfig.findUnique).toHaveBeenCalled();
    });
  });
});

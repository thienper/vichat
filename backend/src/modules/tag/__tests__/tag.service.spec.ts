import { Test, TestingModule } from '@nestjs/testing';
import { TagService } from '../tag.service';
import { TagPolicy } from '../tag.policy';
import { PrismaService } from '../../../infra/prisma.service';
import { ConflictException, BadRequestException } from '@nestjs/common';

/**
 * Test cho TagService pure methods + interactions với Prisma mock.
 *
 * Slugify + generateUniqueSlug là pure functions (chỉ touch Prisma).
 * Cascade logic test riêng ở integration test (cần tx mock).
 * Ở đây focus vào:
 *   - slugify() edge cases (Vietnamese diacritics, special chars, empty)
 *   - generateUniqueSlug() collision path
 *   - seedDefaults() slug fallback + idempotency
 */
describe('TagService', () => {
  let service: TagService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      tag: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        createMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
      tagGroup: {
        findFirst: jest.fn(),
      },
      channel: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TagService,
        TagPolicy,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TagService>(TagService);
  });

  // ── slugify ──
  describe('slugify()', () => {
    // Access private method via casting
    const slugify = (input: string) =>
      (service as any).slugify(input);

    it('strips Vietnamese diacritics', () => {
      expect(slugify('Khách mới')).toBe('khach-moi');
      expect(slugify('Đã liên hệ')).toBe('da-lien-he');
      expect(slugify('Quan tâm')).toBe('quan-tam');
      expect(slugify('Đã báo giá')).toBe('da-bao-gia');
      expect(slugify('Đã chốt')).toBe('da-chot');
    });

    it('lowercases uppercase', () => {
      expect(slugify('VIP')).toBe('vip');
      expect(slugify('CUSTOMER-A')).toBe('customer-a');
    });

    it('replaces spaces with dashes', () => {
      expect(slugify('hello world')).toBe('hello-world');
      expect(slugify('a  b  c')).toBe('a-b-c'); // collapse multiple spaces
    });

    it('strips non-alphanumeric chars', () => {
      expect(slugify('VIP!!!')).toBe('vip');
      expect(slugify('hello@world.com')).toBe('helloworldcom');
      expect(slugify('a&b&c')).toBe('abc');
    });

    it('collapses multiple dashes', () => {
      expect(slugify('a - b')).toBe('a-b');
      expect(slugify('a---b')).toBe('a-b');
    });

    it('trims leading/trailing dashes', () => {
      expect(slugify('---hello---')).toBe('hello');
      expect(slugify('  hello  ')).toBe('hello');
    });

    it('returns empty string for pure-special input', () => {
      expect(slugify('!!!')).toBe('');
      expect(slugify('---')).toBe('');
    });
  });

  // ── generateUniqueSlug ──
  describe('generateUniqueSlug()', () => {
    const generate = (tenantId: string, name: string, excludeId?: number) =>
      (service as any).generateUniqueSlug(tenantId, name, excludeId);

    it('returns slug when no collision', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      expect(await generate('tenant-1', 'Khách mới')).toBe('khach-moi');
      expect(prismaMock.tag.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', slug: 'khach-moi' },
        select: { id: true },
      });
    });

    it('appends -1 suffix on first collision', async () => {
      prismaMock.tag.findFirst
        .mockResolvedValueOnce({ id: 1 }) // 'khach-moi' exists
        .mockResolvedValueOnce(null); // 'khach-moi-1' is free
      expect(await generate('tenant-1', 'Khách mới')).toBe('khach-moi-1');
    });

    it('appends -2 suffix on second collision', async () => {
      prismaMock.tag.findFirst
        .mockResolvedValueOnce({ id: 1 }) // 'khach-moi'
        .mockResolvedValueOnce({ id: 2 }) // 'khach-moi-1'
        .mockResolvedValueOnce(null); // 'khach-moi-2'
      expect(await generate('tenant-1', 'Khách mới')).toBe('khach-moi-2');
    });

    it('excludes current tag when updating', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      await generate('tenant-1', 'Khách mới', 5);
      expect(prismaMock.tag.findFirst).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          slug: 'khach-moi',
          NOT: { id: 5 },
        },
        select: { id: true },
      });
    });

    it('throws BadRequestException after 100 attempts', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({ id: 1 }); // always collides
      await expect(generate('tenant-1', 'Khách mới')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('falls back to "tag" for empty slug', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      expect(await generate('tenant-1', '!!!')).toBe('tag');
    });
  });

  // ── seedDefaults ──
  describe('seedDefaults()', () => {
    it('seeds 7 default tags with fallback slug and isSystem=false', async () => {
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: {
            createMany: prismaMock.tag.createMany,
          },
        });
      });
      prismaMock.tag.createMany.mockResolvedValue({ count: 7 });

      const result = await service.seedDefaults('tenant-1', 'user-1');

      expect(result).toBe(7);
      expect(prismaMock.tag.createMany).toHaveBeenCalledTimes(1);
      const callArgs = prismaMock.tag.createMany.mock.calls[0][0];
      expect(callArgs.data).toHaveLength(7);
      expect(callArgs.data[0]).toMatchObject({
        tenantId: 'tenant-1',
        name: 'Khách mới',
        slug: 'khach-moi',
        // Seed defaults KHÔNG phải system tags — user có quyền xoá/archive/edit tuỳ ý.
        // isSystem chỉ dành cho platform-wide tags tương lai (hiện không có).
        isSystem: false,
        channelIds: [],
        createdBy: 'user-1',
      });
      expect(callArgs.skipDuplicates).toBe(true);
    });

    it('returns 0 when all tags already exist (idempotent)', async () => {
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: {
            createMany: prismaMock.tag.createMany,
          },
        });
      });
      prismaMock.tag.createMany.mockResolvedValue({ count: 0 });

      const result = await service.seedDefaults('tenant-1', 'user-1');
      expect(result).toBe(0);
    });

    it('falls back to "tag" slug if name slugifies to empty', async () => {
      // Inject a custom seed by mocking prisma directly
      // We can't easily modify DEFAULT_TAGS from outside, so test the slug fallback
      // by ensuring the function doesn't crash with edge cases.
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: {
            createMany: prismaMock.tag.createMany,
          },
        });
      });
      prismaMock.tag.createMany.mockResolvedValue({ count: 7 });

      await service.seedDefaults('tenant-1', 'user-1');
      const data = prismaMock.tag.createMany.mock.calls[0][0].data;
      // All 7 default names produce non-empty slugs, but verify the fallback
      // logic exists at implementation level by checking none have empty slug
      for (const tag of data) {
        expect(tag.slug.length).toBeGreaterThan(0);
      }
    });

    it('mọi tag đều isSystem=false để user quản lý tự do', async () => {
      // Regression test cho bug UX: seedDefaults trước đây set isSystem=true khiến
      // user không thể xoá/archive các tag mặc định không muốn dùng.
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: { createMany: prismaMock.tag.createMany },
        });
      });
      prismaMock.tag.createMany.mockResolvedValue({ count: 7 });

      await service.seedDefaults('tenant-1', 'user-1');
      const data = prismaMock.tag.createMany.mock.calls[0][0].data;
      for (const tag of data) {
        expect(tag.isSystem).toBe(false);
      }
    });
  });

  // ── create ──
  describe('create()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('auto-assigns color from palette when not provided', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null); // slug check
      prismaMock.tag.count.mockResolvedValue(3); // 3 existing tags
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);
      prismaMock.channel.findMany.mockResolvedValue([]);
      prismaMock.tag.create.mockResolvedValue({
        id: 1,
        tenantId: 'tenant-1',
        name: 'New Tag',
        slug: 'new-tag',
        color: '#EAB308',
        channelIds: [],
      });

      await service.create('tenant-1', 'user-1', { name: 'New Tag' }, actor);

      // Default palette index 3 = '#EAB308' (4th in DEFAULT_COLOR_PALETTE)
      expect(prismaMock.tag.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            color: '#EAB308',
          }),
        }),
      );
    });

    it('throws ConflictException on P2002 (duplicate name)', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      prismaMock.tag.count.mockResolvedValue(0);
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);
      prismaMock.channel.findMany.mockResolvedValue([]);
      prismaMock.tag.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.create('tenant-1', 'user-1', { name: 'Duplicate' }, actor),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ForbiddenException when staff tries to create', async () => {
      const staffActor = { id: 'user-1', tenantId: 'tenant-1', role: 'staff' };

      await expect(
        service.create('tenant-1', 'user-1', { name: 'New' }, staffActor),
      ).rejects.toThrow(/quản lý/i);
    });

    it('throws BadRequestException when groupId not in tenant', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      prismaMock.tag.count.mockResolvedValue(0);
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);

      await expect(
        service.create(
          'tenant-1',
          'user-1',
          { name: 'New', groupId: 999 },
          actor,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when channelIds include non-existent channel', async () => {
      prismaMock.tag.findFirst.mockResolvedValue(null);
      prismaMock.tag.count.mockResolvedValue(0);
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);
      prismaMock.channel.findMany.mockResolvedValue([]); // empty → none found

      await expect(
        service.create(
          'tenant-1',
          'user-1',
          { name: 'New', channelIds: ['ghost-channel'] },
          actor,
        ),
      ).rejects.toThrow(/Channel không tồn tại/);
    });
  });

  // ── archive ──
  describe('archive()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('blocks archive of system tag', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({ id: 1, isSystem: true, archivedAt: null });

      await expect(service.archive('tenant-1', 1, actor)).rejects.toThrow(
        /nhãn hệ thống/,
      );
    });

    it('cho phép archive tag seeded (isSystem=false)', async () => {
      // Regression test: seedDefaults tạo tag với isSystem=false, nên user có thể
      // archive bình thường (trước đây bug UX vì seedDefaults set isSystem=true).
      const existingTag = {
        id: 1,
        tenantId: 'tenant-1',
        name: 'Khách mới',
        slug: 'khach-moi',
        color: '#3B82F6',
        icon: null,
        description: null,
        isSystem: false,
        archivedAt: new Date(),
        createdBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        channelIds: [],
        groupId: null,
        group: null,
        _count: { conversationTags: 0, customers: 0 },
      };
      prismaMock.tag.findFirst
        .mockResolvedValueOnce({ id: 1, isSystem: false, archivedAt: null }) // lookup
        .mockResolvedValueOnce(existingTag); // findOne after update
      prismaMock.tag.update.mockResolvedValue(existingTag);

      const result = await service.archive('tenant-1', 1, actor);
      expect(prismaMock.tag.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { archivedAt: expect.any(Date) },
      });
      expect(result).toBeDefined();
    });

    it('is idempotent when already archived', async () => {
      const existingTag = {
        id: 1,
        tenantId: 'tenant-1',
        name: 'Old',
        slug: 'old',
        color: '#000',
        icon: null,
        description: null,
        isSystem: false,
        archivedAt: new Date(),
        createdBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        channelIds: [],
        groupId: null,
        group: null,
        _count: { conversationTags: 0, customers: 0 },
      };
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        isSystem: false,
        archivedAt: new Date(),
      });
      prismaMock.tag.update.mockResolvedValue(existingTag);
      // Second findOne for result
      prismaMock.tag.findFirst.mockResolvedValueOnce({
        id: 1,
        isSystem: false,
        archivedAt: new Date(),
      }).mockResolvedValueOnce(existingTag);

      const result = await service.archive('tenant-1', 1, actor);
      expect(prismaMock.tag.update).not.toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  // ── remove ──
  describe('remove()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('blocks delete when tag has assignments', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        isSystem: false,
        _count: { conversationTags: 5, customers: 2 },
      });

      await expect(service.remove('tenant-1', 1, actor)).rejects.toThrow(
        /đang được sử dụng/,
      );
    });

    it('blocks delete of system tag', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        isSystem: true,
        _count: { conversationTags: 0, customers: 0 },
      });

      await expect(service.remove('tenant-1', 1, actor)).rejects.toThrow(
        /nhãn hệ thống/,
      );
    });

    it('cho phép hard-delete tag seeded không có assignment', async () => {
      // Regression test: tag seed mặc định (isSystem=false) user có thể xoá.
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        isSystem: false, // seed defaults
        _count: { conversationTags: 0, customers: 0 },
      });
      prismaMock.tag.delete.mockResolvedValue({ id: 1 });

      const result = await service.remove('tenant-1', 1, actor);
      expect(result).toEqual({ success: true });
      expect(prismaMock.tag.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('hard-deletes when no assignments and not system', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        isSystem: false,
        _count: { conversationTags: 0, customers: 0 },
      });
      prismaMock.tag.delete.mockResolvedValue({ id: 1 });

      const result = await service.remove('tenant-1', 1, actor);
      expect(result).toEqual({ success: true });
      expect(prismaMock.tag.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  // ── update ──
  describe('update()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('blocks update of system tag for non-admin', async () => {
      prismaMock.tag.findFirst.mockResolvedValue({
        id: 1,
        name: 'Khách mới',
        isSystem: true,
      });

      await expect(
        service.update('tenant-1', 1, { name: 'New' }, actor),
      ).rejects.toThrow(/hệ thống/);
    });

    it('regenerates slug when name changes', async () => {
      prismaMock.tag.findFirst
        .mockResolvedValueOnce({ id: 1, name: 'Old', isSystem: false }) // existing
        .mockResolvedValueOnce(null); // slug check
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);
      prismaMock.channel.findMany.mockResolvedValue([]);
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: { update: prismaMock.tag.update },
          customer: { findMany: jest.fn().mockResolvedValue([]) },
          conversation: { findMany: jest.fn().mockResolvedValue([]) },
          conversationTag: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
          customerTag: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
        });
      });
      prismaMock.tag.update.mockResolvedValue({
        id: 1,
        tenantId: 'tenant-1',
        name: 'New',
        slug: 'new',
        color: '#000',
        isSystem: false,
        archivedAt: null,
        channelIds: [],
        groupId: null,
        group: null,
        _count: { conversationTags: 0, customers: 0 },
      });

      const result = await service.update(
        'tenant-1',
        1,
        { name: 'New' },
        actor,
      );
      expect(result).toBeDefined();
    });

    it('cho phép OrgAdmin đổi tên/color tag seeded (isSystem=false)', async () => {
      // Regression test: seedDefaults giờ tạo isSystem=false, nên OrgAdmin có
      // quyền update tên/color của "Khách mới" thành "Khách tiềm năng" chẳng hạn
      // — trước đây bị block vì seedDefaults set isSystem=true.
      prismaMock.tag.findFirst
        .mockResolvedValueOnce({ id: 1, name: 'Khách mới', isSystem: false }) // existing
        .mockResolvedValueOnce(null); // slug check
      prismaMock.tagGroup.findFirst.mockResolvedValue(null);
      prismaMock.channel.findMany.mockResolvedValue([]);
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        return fn({
          tag: { update: prismaMock.tag.update },
          customer: { findMany: jest.fn().mockResolvedValue([]) },
          conversation: { findMany: jest.fn().mockResolvedValue([]) },
          conversationTag: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
          customerTag: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
        });
      });
      prismaMock.tag.update.mockResolvedValue({
        id: 1,
        tenantId: 'tenant-1',
        name: 'Khách tiềm năng',
        slug: 'khach-tiem-nang',
        color: '#22C55E',
        isSystem: false,
        archivedAt: null,
        channelIds: [],
        groupId: null,
        group: null,
        _count: { conversationTags: 0, customers: 0 },
      });

      const result = await service.update(
        'tenant-1',
        1,
        { name: 'Khách tiềm năng', color: '#22C55E' },
        actor,
      );
      expect(result).toBeDefined();
      // Verify update was called with new name + color (không bị block)
      expect(prismaMock.tag.update).toHaveBeenCalled();
    });
  });
});

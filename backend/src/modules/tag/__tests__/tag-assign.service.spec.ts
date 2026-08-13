import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { TagAssignService } from '../tag-assign.service';
import { TagPolicy } from '../tag.policy';
import { PrismaService } from '../../../infra/prisma.service';

/**
 * Test cho TagAssignService — focus vào:
 *   - resolveTargetSet() (idempotent / additive / subtractive merge)
 *   - assertChannelScopeFromTags() (cross-channel + global rules)
 *
 * Các hàm có Prisma transaction (assignToConversation, assignToCustomer) khó
 * test unit với mock — sẽ cover ở integration test trong tương lai.
 */
describe('TagAssignService', () => {
  let service: TagAssignService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      conversation: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      customer: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      tag: {
        findMany: jest.fn(),
      },
      conversationTag: {
        createMany: jest.fn(),
        deleteMany: jest.fn(),
      },
      customerTag: {
        createMany: jest.fn(),
        deleteMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TagAssignService,
        TagPolicy,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TagAssignService>(TagAssignService);
  });

  // ── resolveTargetSet ──
  describe('resolveTargetSet()', () => {
    const resolve = (
      tenantId: string,
      currentTagIds: number[],
      dto: any,
    ) => (service as any).resolveTargetSet(tenantId, currentTagIds, dto);

    it('overrides with tagIds when dto.tagIds is provided', async () => {
      const result = await resolve('tenant-1', [1, 2, 3], { tagIds: [4, 5, 4] });
      // dedup
      expect(result.sort()).toEqual([4, 5]);
    });

    it('returns empty when dto.tagIds is empty array', async () => {
      const result = await resolve('tenant-1', [1, 2, 3], { tagIds: [] });
      expect(result).toEqual([]);
    });

    it('adds to current via dto.add', async () => {
      const result = await resolve('tenant-1', [1, 2], { add: [3, 4] });
      expect(result.sort()).toEqual([1, 2, 3, 4]);
    });

    it('removes from current via dto.remove', async () => {
      const result = await resolve('tenant-1', [1, 2, 3], { remove: [2] });
      expect(result.sort()).toEqual([1, 3]);
    });

    it('combines add and remove (remove then add semantics)', async () => {
      const result = await resolve('tenant-1', [1, 2, 3], { add: [4], remove: [2] });
      expect(result.sort()).toEqual([1, 3, 4]);
    });

    it('handles string IDs in dto.add/remove (cast to number)', async () => {
      const result = await resolve('tenant-1', [1, 2], { add: ['3'] });
      expect(result).toContain(3);
    });

    it('tagIds takes precedence over add/remove', async () => {
      // Nếu tagIds truyền, add/remove bị ignore
      const result = await resolve('tenant-1', [1, 2], { tagIds: [3], add: [4] });
      expect(result).toEqual([3]);
    });

    it('returns current set when no add/remove/tagIds', async () => {
      const result = await resolve('tenant-1', [1, 2, 3], {});
      expect(result.sort()).toEqual([1, 2, 3]);
    });

    it('handles undefined currentTagIds', async () => {
      const result = await resolve('tenant-1', undefined as any, { add: [1] });
      expect(result).toEqual([1]);
    });
  });

  // ── assertChannelScopeFromTags ──
  describe('assertChannelScopeFromTags()', () => {
    const assert = (
      tags: Array<{ id: number; channelIds: string[] }>,
      channelId: string | null,
    ) => (service as any).assertChannelScopeFromTags(tags, channelId);

    it('passes when all tags are global (channelIds = [])', () => {
      expect(() =>
        assert(
          [
            { id: 1, channelIds: [] },
            { id: 2, channelIds: [] },
          ],
          'channel-A',
        ),
      ).not.toThrow();
    });

    it('passes when tag channelIds contains target channelId', () => {
      expect(() =>
        assert([{ id: 1, channelIds: ['channel-A', 'channel-B'] }], 'channel-A'),
      ).not.toThrow();
    });

    it('passes with mixed global + scoped-to-target', () => {
      expect(() =>
        assert(
          [
            { id: 1, channelIds: [] },
            { id: 2, channelIds: ['channel-A'] },
          ],
          'channel-A',
        ),
      ).not.toThrow();
    });

    it('throws when tag is scoped to a different channel', () => {
      expect(() =>
        assert([{ id: 1, channelIds: ['channel-B'] }], 'channel-A'),
      ).toThrow(BadRequestException);
    });

    it('throws when applying scoped tag to customer with channelId=null', () => {
      expect(() =>
        assert([{ id: 1, channelIds: ['channel-A'] }], null),
      ).toThrow(/chưa gắn kênh/);
    });

    it('passes when applying global tag to customer with channelId=null', () => {
      expect(() =>
        assert([{ id: 1, channelIds: [] }], null),
      ).not.toThrow();
    });

    it('reports all violating tag IDs in error message', () => {
      try {
        assert(
          [
            { id: 1, channelIds: ['channel-B'] },
            { id: 2, channelIds: ['channel-C'] },
            { id: 3, channelIds: [] }, // global → OK
          ],
          'channel-A',
        );
        fail('Should have thrown');
      } catch (e: any) {
        expect(e.message).toContain('1');
        expect(e.message).toContain('2');
        expect(e.message).not.toContain('3');
      }
    });

    it('passes with empty tag list', () => {
      expect(() => assert([], 'channel-A')).not.toThrow();
    });
  });

  // ── assignToConversation (smoke) ──
  describe('assignToConversation()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('throws NotFoundException when conversation does not exist', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.assignToConversation(
          'tenant-1',
          'conv-1',
          { tagIds: [1] },
          actor,
        ),
      ).rejects.toThrow(/không tồn tại/);
    });

    it('allows staff to apply (channel scope checked elsewhere)', async () => {
      // Policy: 'apply' returns true cho mọi authenticated user.
      // Channel-scope guard được enforce ở assertChannelScopeFromTags.
      const staffActor = { id: 'user-1', tenantId: 'tenant-1', role: 'staff' };
      prismaMock.conversation.findFirst.mockResolvedValue(null); // → NotFound

      await expect(
        service.assignToConversation(
          'tenant-1',
          'conv-1',
          { tagIds: [1] },
          staffActor,
        ),
      ).rejects.toThrow(/không tồn tại/); // not forbidden
    });

    it('throws BadRequestException when assigning tag to wrong channel', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tagIds: [],
        customerId: null,
        channelId: 'channel-A',
      });
      prismaMock.tag.findMany.mockResolvedValue([
        { id: 1, channelIds: ['channel-B'] }, // scoped to wrong channel
      ]);

      await expect(
        service.assignToConversation(
          'tenant-1',
          'conv-1',
          { tagIds: [1] },
          actor,
        ),
      ).rejects.toThrow(/kênh này/);
    });
  });

  // ── assignToCustomer (smoke) ──
  describe('assignToCustomer()', () => {
    const actor = { id: 'user-1', tenantId: 'tenant-1', role: 'orgadmin' };

    it('throws NotFoundException when customer does not exist', async () => {
      prismaMock.customer.findFirst.mockResolvedValue(null);

      await expect(
        service.assignToCustomer(
          'tenant-1',
          'cust-1',
          { tagIds: [1] },
          actor,
        ),
      ).rejects.toThrow(/Khách hàng không tồn tại/);
    });

    it('throws BadRequestException when tagging with wrong scope', async () => {
      prismaMock.customer.findFirst.mockResolvedValue({
        id: 'cust-1',
        tagIds: [],
        channelId: 'channel-A',
      });
      prismaMock.tag.findMany.mockResolvedValue([
        { id: 1, channelIds: ['channel-B'] },
      ]);

      await expect(
        service.assignToCustomer(
          'tenant-1',
          'cust-1',
          { tagIds: [1] },
          actor,
        ),
      ).rejects.toThrow(/kênh này/);
    });
  });

  // ── getConversationTags (verify archived filter) ──
  describe('getConversationTags()', () => {
    it('filters archived tags by default', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tagIds: [1, 2, 3],
      });
      prismaMock.tag.findMany.mockResolvedValue([
        { id: 1, name: 'Active', color: '#000', slug: 'active', group: null },
        // id 2, 3 are archived → filtered out by DB
      ]);

      const result = await service.getConversationTags('tenant-1', 'conv-1');

      expect(prismaMock.tag.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            archivedAt: null,
          }),
        }),
      );
      expect(result.tags).toHaveLength(1);
    });

    it('returns empty when conversation has no tags', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        tagIds: [],
      });

      const result = await service.getConversationTags('tenant-1', 'conv-1');
      expect(result.tags).toEqual([]);
      expect(prismaMock.tag.findMany).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when conversation missing', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.getConversationTags('tenant-1', 'conv-1'),
      ).rejects.toThrow(/Cuộc hội thoại không tồn tại/);
    });
  });
});

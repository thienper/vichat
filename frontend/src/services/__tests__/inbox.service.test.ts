import { ConversationItem, sortConversations } from '../inbox.service';

function makeConv(overrides: Partial<ConversationItem> & { id: string }): ConversationItem {
  return {
    tenantId: 'tenant-1',
    channelId: 'ch-1',
    platform: 'zalo',
    remoteId: overrides.id,
    title: overrides.id,
    isGroup: false,
    tags: [],
    unreadCount: 0,
    isPinned: false,
    isArchived: false,
    isMuted: false,
    lastMessageAt: '2026-11-24T12:00:00.000Z',
    createdAt: '2026-11-24T10:00:00.000Z',
    updatedAt: '2026-11-24T12:00:00.000Z',
    ...overrides,
  };
}

describe('sortConversations', () => {
  it('should move newly pinned conversation to the top regardless of older lastMessageAt', () => {
    const list = [
      makeConv({ id: 'sang', lastMessageAt: '2026-11-24T22:09:00.000Z', isPinned: false }),
      makeConv({ id: 'thai', lastMessageAt: '2026-11-24T13:18:00.000Z', isPinned: false }),
      makeConv({ id: 'quang', lastMessageAt: '2026-11-24T12:57:00.000Z', isPinned: true }),
    ];

    const sorted = sortConversations(list);

    expect(sorted.map((c) => c.id)).toEqual(['quang', 'sang', 'thai']);
    // Must not mutate original array
    expect(list.map((c) => c.id)).toEqual(['sang', 'thai', 'quang']);
  });

  it('should order multiple pinned conversations by lastMessageAt descending above unpinned ones', () => {
    const list = [
      makeConv({ id: 'unpinned-newest', lastMessageAt: '2026-11-24T23:00:00.000Z', isPinned: false }),
      makeConv({ id: 'pinned-older', lastMessageAt: '2026-11-24T11:00:00.000Z', isPinned: true }),
      makeConv({ id: 'pinned-newer', lastMessageAt: '2026-11-24T15:00:00.000Z', isPinned: true }),
    ];

    const sorted = sortConversations(list);
    expect(sorted.map((c) => c.id)).toEqual(['pinned-newer', 'pinned-older', 'unpinned-newest']);
  });

  it('should move an unpinned conversation back to its chronological position', () => {
    const list = [
      makeConv({ id: 'quang', lastMessageAt: '2026-11-24T12:57:00.000Z', isPinned: false }),
      makeConv({ id: 'sang', lastMessageAt: '2026-11-24T22:09:00.000Z', isPinned: false }),
      makeConv({ id: 'thai', lastMessageAt: '2026-11-24T13:18:00.000Z', isPinned: false }),
    ];

    const sorted = sortConversations(list);
    expect(sorted.map((c) => c.id)).toEqual(['sang', 'thai', 'quang']);
  });

  it('should fall back to updatedAt when lastMessageAt is null', () => {
    const list = [
      makeConv({ id: 'older', lastMessageAt: null, updatedAt: '2026-11-24T08:00:00.000Z' }),
      makeConv({ id: 'newer', lastMessageAt: null, updatedAt: '2026-11-24T09:00:00.000Z' }),
    ];

    expect(sortConversations(list).map((c) => c.id)).toEqual(['newer', 'older']);
  });
});

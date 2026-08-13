'use client';

import { useEffect, useState, useCallback } from 'react';
import { TagService } from '../../services/tag.service';
import type { Tag, TagSummary } from '../../types/tag';

/**
 * useTagCache — hook chia sẻ list tags giữa các trang.
 *
 * Phase 3: per-channel cache. Mỗi consumer truyền `channelId` để lấy subset
 * tag phù hợp với context hiện tại:
 *   - `useTagCache()`          → key `'__all__'`: admin pages cần mọi tag (kể cả scoped).
 *   - `useTagCache('abc-uuid')`→ key `'abc-uuid'`: inbox của channel đó.
 *   - `useTagCache(null)`      → key `'__global__'`: cross-channel customer
 *                                  (chỉ thấy tag global — BE đã filter sẵn).
 *   - `useTagCache(undefined)` → tương đương `useTagCache()` (mặc định = all).
 *
 * Cache tách riêng cho mỗi key (module-scoped Map), refetch theo TTL 5 phút.
 *
 * `invalidateTagCache()` clear toàn bộ (admin CRUD ảnh hưởng mọi scope).
 *
 * @example
 *   const { tags, tagMap, refresh } = useTagCache(conv?.channelId);
 *   <TagBadge {...tagMap[5]} />
 */

const TAG_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

type ChannelKey = '__all__' | '__global__' | string;

interface CacheEntry {
  items: Tag[];
  map: Map<number, TagSummary>;
  loadedAt: number;
}

const _cache = new Map<ChannelKey, CacheEntry>();
const _inflight = new Map<ChannelKey, Promise<void>>();

function buildKey(channelId?: string | null): ChannelKey {
  if (channelId === undefined) return '__all__';
  if (channelId === null) return '__global__';
  return channelId;
}

async function loadFromApi(channelId?: string | null): Promise<{ items: Tag[]; map: Map<number, TagSummary> }> {
  const params: { archived: 'false'; limit: number; channelId?: string } = {
    archived: 'false',
    limit: 500,
  };
  // channelId=undefined → key '__all__' → không truyền channelId, BE trả tất cả.
  // channelId=string → truyền để BE filter.
  // channelId=null → truyền channelId='' là không hợp lệ; cách an toàn nhất là
  //   load all rồi FE filter, hoặc gọi BE với marker đặc biệt. Hiện Phase 3 BE
  //   chỉ filter khi channelId truthy, nên null = load all rồi FE filter lấy global.
  if (channelId) params.channelId = channelId;

  const res = await TagService.listTags(params);
  let items = res.items;
  let map = new Map<number, TagSummary>();
  for (const t of items) {
    map.set(t.id, TagService.toSummary(t));
  }

  if (channelId === null) {
    // Cross-channel target: chỉ giữ tag global (channelIds rỗng)
    items = items.filter((t) => !t.channelIds || t.channelIds.length === 0);
    map = new Map<number, TagSummary>();
    for (const t of items) {
      map.set(t.id, TagService.toSummary(t));
    }
  }

  return { items, map };
}

async function ensureLoaded(key: ChannelKey, channelId: string | null | undefined, force = false): Promise<void> {
  const now = Date.now();
  const existing = _cache.get(key);
  if (!force && existing && now - existing.loadedAt < TAG_CACHE_TTL_MS) {
    return;
  }
  const inflight = _inflight.get(key);
  if (inflight) return inflight;

  const p = (async () => {
    try {
      const { items, map } = await loadFromApi(channelId);
      _cache.set(key, { items, map, loadedAt: Date.now() });
    } finally {
      _inflight.delete(key);
    }
  })();
  _inflight.set(key, p);
  return p;
}

/**
 * Hook trả về { tags, tagMap, loading, refresh } cho 1 channel context.
 * Component gọi nhiều lần với cùng channelId sẽ share cache entry.
 */
export function useTagCache(channelId?: string | null) {
  const key = buildKey(channelId);
  const [, setTick] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await ensureLoaded(key, channelId, true);
      setTick((t) => t + 1);
    } finally {
      setLoading(false);
    }
  }, [key, channelId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await ensureLoaded(key, channelId);
        if (!cancelled) setTick((t) => t + 1);
      } catch (e) {
        console.error('[useTagCache] failed to load tags:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key, channelId]);

  const entry = _cache.get(key);
  const tags = entry?.items ?? [];
  const tagMap = entry?.map ?? new Map<number, TagSummary>();

  return { tags, tagMap, loading, refresh };
}

/**
 * Force-invalidate toàn bộ cache khi CRUD tag (admin pages).
 * Phase 3: admin CRUD ảnh hưởng mọi scope → clear hết, mọi consumer sẽ tự refetch
 * theo TTL hoặc lần mount tiếp theo.
 */
export function invalidateTagCache(): void {
  _cache.clear();
  _inflight.clear();
}
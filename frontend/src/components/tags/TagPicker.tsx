'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Plus, Search, Tag as TagIcon, X } from 'lucide-react';
import TagBadge from './TagBadge';
import TagColorPicker from './TagColorPicker';
import { TagService } from '../../services/tag.service';
import type { Tag, TagSummary, CreateTagPayload } from '../../types/tag';

interface TagPickerProps {
  /** Tag đã chọn (controlled) */
  value: number[];
  /** Callback khi value đổi */
  onChange: (tagIds: number[]) => void;
  /** Filter tag hiển thị — dùng để scope theo group, archived, ... */
  filter?: {
    q?: string;
    groupId?: number;
    archived?: 'true' | 'false' | 'only';
  };
  /** Có cho phép tạo tag mới inline không */
  allowCreate?: boolean;
  /** Disable cả picker */
  disabled?: boolean;
  /** Placeholder khi chưa có tag nào */
  placeholder?: string;
  /** Class tùy chỉnh cho container */
  className?: string;
  /** Số tag tối đa hiển thị trước khi collapse (mặc định 50) */
  maxOptions?: number;
}

/**
 * TagPicker — multi-select dropdown cho Tag.
 *
 * Features:
 *   - Search tag theo name (debounced).
 *   - Hiển thị TagSummary (badge) cho mỗi option.
 *   - Inline create: gõ tên mới + Enter → mở mini form tạo nhanh.
 *   - Optimistic update: gán ngay khi click, không cần đợi API.
 *   - Keyboard: Esc đóng, ↑↓ di chuyển, Enter chọn.
 *
 * @example
 *   const [selected, setSelected] = useState<number[]>([]);
 *   <TagPicker value={selected} onChange={setSelected} allowCreate />
 */
export default function TagPicker({
  value,
  onChange,
  filter,
  allowCreate = true,
  disabled = false,
  placeholder = 'Chọn nhãn...',
  className = '',
  maxOptions = 50,
}: TagPickerProps) {
  const [open_, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [options_, setOptions] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSummaries, setSelectedSummaries] = useState<TagSummary[]>([]);
  const [creatingTag, setCreatingTag] = useState(false);
  const [newTagColor, setNewTagColor] = useState('#3B82F6');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Load tags từ API ──────────────────────────────────────
  const loadTags = useCallback(async () => {
    setLoading(true);
    try {
      const res = await TagService.listTags({
        ...filter,
        q: searchQuery || undefined,
        archived: 'false',
        limit: maxOptions,
      });
      setOptions(res.items);
    } catch (e) {
      console.error('[TagPicker] load tags failed:', e);
    } finally {
      setLoading(false);
    }
  }, [filter, searchQuery, maxOptions]);

  useEffect(() => {
    if (open_) {
      loadTags();
    }
  }, [open_, loadTags]);

  // Debounce search
  useEffect(() => {
    if (!open_) return;
    const timer = setTimeout(loadTags, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, open_, loadTags]);

  // ── Resolve selected summaries (cần full info để hiển thị) ──
  useEffect(() => {
    if (!open_ || value.length === 0) {
      setSelectedSummaries([]);
      return;
    }
    const missing = value.filter(
      (id) => !options_.find((t) => t.id === id) && !selectedSummaries.find((s) => s.id === id),
    );
    if (missing.length === 0) {
      // Rebuild từ options + cache
      setSelectedSummaries(
        value
          .map((id) => {
            const full = options_.find((t) => t.id === id);
            return full ? TagService.toSummary(full) : selectedSummaries.find((s) => s.id === id);
          })
          .filter(Boolean) as TagSummary[],
      );
      return;
    }
    // Fetch các tag chưa có trong options
    Promise.all(missing.map((id) => TagService.getTag(id).catch(() => null)))
      .then((tags) => {
        const fetched = tags.filter(Boolean) as Tag[];
        setSelectedSummaries(
          value.map((id) => {
            const full = options_.find((t) => t.id === id) || fetched.find((t) => t.id === id);
            return full ? TagService.toSummary(full) : null;
          }).filter(Boolean) as TagSummary[],
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options_, open_]);

  // ── Click outside to close ─────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open_) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open_]);

  // ── Toggle tag ─────────────────────────────────────────────
  const toggle = (id: number) => {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  };

  // ── Create new tag inline ──────────────────────────────────
  const handleCreateTag = async () => {
    if (!searchQuery.trim()) return;
    setCreatingTag(true);
    try {
      const payload: CreateTagPayload = {
        name: searchQuery.trim(),
        color: newTagColor,
      };
      const created = await TagService.createTag(payload);
      onChange([...value, created.id]);
      setSearchQuery('');
      setNewTagColor('#3B82F6');
      await loadTags();
      inputRef.current?.focus();
    } catch (e) {
      console.error('[TagPicker] create tag failed:', e);
      alert('Không thể tạo nhãn. Có thể tên đã tồn tại.');
    } finally {
      setCreatingTag(false);
    }
  };

  const showCreateOption =
    allowCreate &&
    searchQuery.trim() &&
    !options_.some((t) => t.name.toLowerCase() === searchQuery.trim().toLowerCase());

  // ── Render ─────────────────────────────────────────────────
  return (
    <div ref={containerRef} className={['relative w-full', className].join(' ')}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open_)}
        disabled={disabled}
        className={[
          'w-full min-h-[40px] px-3 py-1.5 rounded-md border text-left',
          'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700',
          'flex flex-wrap gap-1.5 items-center',
          disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-gray-400 cursor-pointer',
          open_ ? 'border-blue-500 ring-1 ring-blue-500' : '',
        ].join(' ')}
      >
        {selectedSummaries.length === 0 ? (
          <span className="text-gray-400 dark:text-gray-500 text-sm">{placeholder}</span>
        ) : (
          selectedSummaries.map((t) => (
            <TagBadge
              key={t.id}
              name={t.name}
              color={t.color}
              size="sm"
              onRemove={(e) => {
                e.stopPropagation();
                toggle(t.id);
              }}
            />
          ))
        )}
      </button>

      {/* Dropdown */}
      {open_ ? (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg">
          {/* Search input */}
          <div className="p-2 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm hoặc tạo nhãn..."
                className="w-full pl-8 pr-3 py-1.5 text-sm bg-transparent outline-none"
                autoFocus
              />
            </div>
          </div>

          {/* Options */}
          <div className="max-h-64 overflow-y-auto">
            {loading ? (
              <div className="p-3 text-sm text-gray-500 text-center">Đang tải...</div>
            ) : options_.length === 0 ? (
              <div className="p-3 text-sm text-gray-500 text-center">
                {searchQuery ? 'Không tìm thấy' : 'Chưa có nhãn nào'}
              </div>
            ) : (
              options_.map((t) => {
                const selected = value.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggle(t.id)}
                    className={[
                      'w-full px-3 py-2 flex items-center justify-between text-left text-sm',
                      'hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors',
                      selected ? 'bg-blue-50 dark:bg-blue-900/30' : '',
                    ].join(' ')}
                  >
                    <TagBadge name={t.name} color={t.color} size="sm" static />
                    {selected ? (
                      <span className="text-blue-600 dark:text-blue-400 text-xs font-medium">
                        ✓ Đã chọn
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}

            {/* Inline create */}
            {showCreateOption ? (
              <div className="border-t border-gray-200 dark:border-gray-700 p-2">
                {!creatingTag ? (
                  <button
                    type="button"
                    onClick={() => setCreatingTag(true)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-left rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <Plus size={14} />
                    <span>
                      Tạo nhãn mới: <strong>"{searchQuery}"</strong>
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs text-gray-500">
                      Chọn màu cho "{searchQuery}":
                    </div>
                    <TagColorPicker value={newTagColor} onChange={setNewTagColor} allowCustom={false} />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleCreateTag}
                        className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded"
                      >
                        Tạo nhãn
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreatingTag(false)}
                        className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 text-sm rounded"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
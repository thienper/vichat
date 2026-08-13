'use client';

import React from 'react';
import { X } from 'lucide-react';
import TagBadge from './TagBadge';
import { useTagCache } from './useTagCache';

interface TagFilterChipsProps {
  /** Selected tag IDs đang active filter */
  value: number[];
  /** Callback khi toggle một tag */
  onChange: (tagIds: number[]) => void;
  /** Filter mode: 'any' (match 1 trong các), 'all' (match tất cả) */
  mode?: 'any' | 'all';
  /** Callback đổi mode (nếu undefined → ẩn toggle) */
  onModeChange?: (mode: 'any' | 'all') => void;
  /** Show clear all button */
  showClear?: boolean;
  /** Style variant */
  variant?: 'default' | 'compact';
  className?: string;
}

/**
 * TagFilterChips — thanh filter nhãn ngang (horizontal multi-select chips).
 *
 * Behavior:
 *   - Click chip → toggle filter.
 *   - Mode chip nhỏ ở cuối để chuyển ANY ↔ ALL.
 *   - Selected chip có viền + icon X (remove) → match trực quan với design inbox.
 *
 * @example
 *   const [filterIds, setFilterIds] = useState<number[]>([]);
 *   <TagFilterChips
 *     value={filterIds}
 *     onChange={setFilterIds}
 *     mode={mode}
 *     onModeChange={setMode}
 *   />
 */
export default function TagFilterChips({
  value,
  onChange,
  mode = 'any',
  onModeChange,
  showClear = true,
  variant = 'default',
  className = '',
}: TagFilterChipsProps) {
  const { tagMap } = useTagCache();

  if (tagMap.size === 0) {
    return null;
  }

  const tags = Array.from(tagMap.values());

  const toggle = (id: number) => {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  };

  return (
    <div className={['flex flex-wrap items-center gap-1.5', className].join(' ')}>
      {/* "All tags" sentinel — không filter theo tag */}
      <button
        type="button"
        onClick={() => onChange([])}
        className={[
          'px-2.5 rounded-full text-[11px] font-semibold border transition',
          value.length === 0
            ? 'bg-slate-800 text-white border-slate-800'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
          variant === 'compact' ? 'py-0.5' : 'py-1',
        ].join(' ')}
      >
        Tất cả
      </button>

      {tags.map((tag) => {
        const selected = value.includes(tag.id);
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => toggle(tag.id)}
            className={[
              'group inline-flex items-center gap-1 rounded-full transition',
              variant === 'compact' ? 'py-0.5' : 'py-1',
              selected
                ? 'ring-2 ring-offset-1 ring-slate-400'
                : 'hover:opacity-80',
            ].join(' ')}
          >
            <TagBadge
              name={tag.name}
              color={tag.color}
              size={variant === 'compact' ? 'sm' : 'md'}
              static
            />
            {selected ? (
              <span className="-ml-1 mr-1">
                <X size={12} className="text-white drop-shadow" />
              </span>
            ) : null}
          </button>
        );
      })}

      {/* ANY ↔ ALL switch */}
      {onModeChange && value.length > 1 ? (
        <div className="ml-2 inline-flex items-center bg-slate-100 rounded-full p-0.5">
          <button
            type="button"
            onClick={() => onModeChange('any')}
            className={[
              'px-2.5 py-1 rounded-full text-[11px] font-semibold transition',
              mode === 'any'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            ].join(' ')}
            title="Khớp 1 trong các nhãn"
          >
            Hoặc
          </button>
          <button
            type="button"
            onClick={() => onModeChange('all')}
            className={[
              'px-2.5 py-1 rounded-full text-[11px] font-semibold transition',
              mode === 'all'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            ].join(' ')}
            title="Phải có tất cả nhãn"
          >
            Và
          </button>
        </div>
      ) : null}

      {/* Clear button */}
      {showClear && value.length > 0 ? (
        <button
          type="button"
          onClick={() => onChange([])}
          className="px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700 underline"
        >
          Xóa lọc
        </button>
      ) : null}
    </div>
  );
}
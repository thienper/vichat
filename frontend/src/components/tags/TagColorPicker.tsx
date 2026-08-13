'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Check } from 'lucide-react';

/**
 * 24 màu production-safe (đã kiểm tra WCAG AA contrast với text trắng/đen).
 * Mirror với backend TagService.DEFAULT_COLOR_PALETTE.
 */
const PRESET_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
  '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
  '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
  '#EC4899', '#F43F5E', '#6B7280', '#71717A', '#78716C',
  '#57534E', '#44403C', '#52525B', '#1E40AF',
];

interface TagColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  /** Hiển thị input nhập custom hex (default true) */
  allowCustom?: boolean;
  className?: string;
}

/**
 * TagColorPicker — chọn màu cho tag.
 * - Click vào ô màu preset → chọn.
 * - Click vào custom input → gõ hex hợp lệ.
 *
 * @example
 *   <TagColorPicker value="#3B82F6" onChange={setColor} />
 */
export default function TagColorPicker({
  value,
  onChange,
  allowCustom = true,
  className = '',
}: TagColorPickerProps) {
  return (
    <div className={['flex flex-col gap-2', className].join(' ')}>
      <div className="grid grid-cols-8 gap-1.5">
        {PRESET_COLORS.map((c) => {
          const selected = c.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={[
                'aspect-square rounded-md border transition-all hover:scale-110',
                selected
                  ? 'border-gray-900 dark:border-white ring-2 ring-offset-1 ring-gray-400'
                  : 'border-transparent',
              ].join(' ')}
              style={{ backgroundColor: c }}
              aria-label={`Chọn màu ${c}`}
              title={c}
            >
              {selected ? (
                <Check size={14} className="mx-auto text-white drop-shadow" />
              ) : null}
            </button>
          );
        })}
      </div>

      {allowCustom ? (
        <CustomColorInput value={value} onChange={onChange} />
      ) : null}
    </div>
  );
}

function CustomColorInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const [custom, setCustom] = useState(value);
  const isValid = /^#[A-Fa-f0-9]{6}$/.test(custom);

  // Đồng bộ khi value từ ngoài thay đổi (vd: reset form)
  useEffect(() => {
    setCustom(value);
  }, [value]);

  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 rounded border border-gray-300 dark:border-gray-700 cursor-pointer"
        aria-label="Color picker"
      />
      <input
        type="text"
        value={custom}
        onChange={(e) => setCustom(e.target.value)}
        onBlur={() => {
          if (isValid) onChange(custom.toUpperCase());
          else setCustom(value); // revert
        }}
        placeholder="#3B82F6"
        className={[
          'flex-1 px-2 py-1.5 text-sm rounded border outline-none font-mono uppercase',
          'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700',
          'focus:border-blue-500',
          !isValid && custom ? 'border-red-500' : '',
        ].join(' ')}
        maxLength={7}
      />
    </div>
  );
}
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SegmentedTabItem<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Số đếm nhỏ cạnh nhãn. Bỏ trống = không hiện; `0` chỉ hiện khi `showZeroCount`. */
  count?: number | null;
  /** Đổi màu số đếm sang cam để báo "cần xử lý" (vd: Chờ tiếp nhận). */
  attention?: boolean;
  icon?: React.ElementType;
  disabled?: boolean;
}

/**
 * Tab dạng nút gạt — MỘT kiểu duy nhất cho toàn app (lọc trạng thái, chọn
 * khoảng thời gian, chuyển chế độ xem…). Chỉ điều khiển giá trị; nội dung bên
 * dưới do trang tự render theo `value`.
 */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  size = 'md',
  showZeroCount = false,
  className,
  'aria-label': ariaLabel,
}: {
  items: ReadonlyArray<SegmentedTabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  showZeroCount?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        const showCount = item.count != null && (item.count > 0 || showZeroCount);
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
              size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
              active
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{item.label}</span>
            {showCount && (
              <span
                className={cn(
                  'min-w-4 rounded-full px-1.5 text-center text-[10px] font-bold leading-4',
                  active
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : item.attention
                      ? 'bg-amber-500 text-white'
                      : 'bg-muted-foreground/15 text-muted-foreground',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

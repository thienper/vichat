'use client';

import * as React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Khung chứa thanh tìm kiếm + bộ lọc + tab của 1 danh sách. */
export function FilterBar({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-3 sm:p-4 space-y-3 shadow-xs', className)}>
      {children}
    </div>
  );
}

/** Ô tìm kiếm chuẩn (icon kính lúp + nút xoá nhanh). */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm…',
  className,
  id,
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** id của thẻ `<input>` (vd: để phím tắt focus vào ô tìm kiếm). */
  id?: string;
  'aria-label'?: string;
}) {
  return (
    <div className={cn('relative w-full sm:w-72 md:w-80', className)}>
      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9 h-9 text-xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Xoá tìm kiếm"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/** `<select>` gọn dùng cho bộ lọc (nguồn, kênh, trạng thái…). */
export function FilterSelect({
  className,
  ...props
}: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

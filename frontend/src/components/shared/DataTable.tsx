'use client';

import * as React from 'react';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  /** class cho cả ô tiêu đề lẫn ô dữ liệu (vd: độ rộng tối thiểu). */
  className?: string;
}

export interface DataTableSelection {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
}

const ALIGN: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

/**
 * Bảng dữ liệu chuẩn: Card + tiêu đề in hoa + hàng hover + skeleton khi tải +
 * trạng thái rỗng + (tuỳ chọn) cột tick chọn. Mô tả cột bằng `columns` thay vì
 * tự viết lại `<Table>` ở từng trang.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  loadingRows = 5,
  empty,
  onRowClick,
  rowClassName,
  selection,
  title,
  icon: TitleIcon,
  footer,
  tableClassName,
  className,
}: {
  columns: ReadonlyArray<DataTableColumn<T>>;
  rows: ReadonlyArray<T>;
  rowKey: (row: T) => string;
  loading?: boolean;
  loadingRows?: number;
  /** Nội dung khi không có dòng nào (thường là `<EmptyState bare />`). */
  empty?: React.ReactNode;
  onRowClick?: (row: T) => void;
  /** class thêm cho từng hàng (vd: tô nổi hàng đang sửa). */
  rowClassName?: (row: T) => string | undefined;
  selection?: DataTableSelection;
  /** Tiêu đề (kèm `icon`) hiển thị trên đầu Card của bảng. */
  title?: React.ReactNode;
  icon?: React.ElementType;
  /** Thanh chân bảng (vd: "Hiển thị 10 / 50", phân trang) — nằm trong Card, dưới bảng. */
  footer?: React.ReactNode;
  /** class cho thẻ `<table>` (vd: `min-w-[900px]` để bảng cuộn ngang trên màn nhỏ). */
  tableClassName?: string;
  className?: string;
}) {
  const allSelected =
    !!selection && rows.length > 0 && rows.every((r) => selection.selected.has(rowKey(r)));

  const toggleAll = (checked: boolean) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    rows.forEach((r) => (checked ? next.add(rowKey(r)) : next.delete(rowKey(r))));
    selection.onChange(next);
  };

  const toggleOne = (key: string, checked: boolean) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (checked) next.add(key);
    else next.delete(key);
    selection.onChange(next);
  };

  const colSpan = columns.length + (selection ? 1 : 0);
  const showEmpty = !loading && rows.length === 0;

  return (
    <Card className={cn('border-border bg-card overflow-hidden shadow-xs py-0 gap-0', className)}>
      {title && (
        <div className="flex items-center gap-2 px-4 sm:px-5 py-3 border-b border-border text-sm font-semibold text-foreground">
          {TitleIcon && <TitleIcon className="w-4 h-4 text-primary shrink-0" />}
          {title}
        </div>
      )}
      <Table className={tableClassName}>
        <TableHeader>
          <TableRow className="border-b border-border hover:bg-transparent">
            {selection && (
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(v) => toggleAll(v === true)}
                  aria-label="Chọn tất cả"
                  disabled={rows.length === 0}
                />
              </TableHead>
            )}
            {columns.map((c) => (
              <TableHead
                key={c.key}
                className={cn(
                  'text-xs font-semibold uppercase tracking-wider',
                  ALIGN[c.align ?? 'left'],
                  c.className,
                )}
              >
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading &&
            Array.from({ length: loadingRows }).map((_, i) => (
              <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                <TableCell colSpan={colSpan}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {!loading &&
            rows.map((row, index) => {
              const key = rowKey(row);
              return (
                <TableRow
                  key={key}
                  data-state={selection?.selected.has(key) ? 'selected' : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(onRowClick && 'cursor-pointer', rowClassName?.(row))}
                >
                  {selection && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selection.selected.has(key)}
                        onCheckedChange={(v) => toggleOne(key, v === true)}
                        aria-label="Chọn dòng"
                      />
                    </TableCell>
                  )}
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn(ALIGN[c.align ?? 'left'], c.className)}>
                      {c.cell(row, index)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          {showEmpty && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colSpan} className="p-0">
                {empty ?? (
                  <div className="py-10 text-center text-xs text-muted-foreground">Không có dữ liệu</div>
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {footer && (
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border text-xs text-muted-foreground font-medium">
          {footer}
        </div>
      )}
    </Card>
  );
}

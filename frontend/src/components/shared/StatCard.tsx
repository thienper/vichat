import * as React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export type StatTone = 'primary' | 'amber' | 'blue' | 'emerald' | 'violet' | 'rose' | 'slate';

const TONES: Record<StatTone, { tile: string; value: string; active: string }> = {
  primary: { tile: 'bg-primary/10 text-primary', value: 'text-foreground', active: 'ring-2 ring-primary/40 border-primary/50' },
  amber: { tile: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', value: 'text-amber-600 dark:text-amber-400', active: 'ring-2 ring-amber-500/50 border-amber-500/60' },
  blue: { tile: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', value: 'text-blue-600 dark:text-blue-400', active: 'ring-2 ring-blue-500/50 border-blue-500/60' },
  emerald: { tile: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', value: 'text-emerald-600 dark:text-emerald-400', active: 'ring-2 ring-emerald-500/50 border-emerald-500/60' },
  violet: { tile: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', value: 'text-violet-600 dark:text-violet-400', active: 'ring-2 ring-violet-500/50 border-violet-500/60' },
  rose: { tile: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', value: 'text-rose-600 dark:text-rose-400', active: 'ring-2 ring-rose-500/50 border-rose-500/60' },
  slate: { tile: 'bg-muted text-muted-foreground', value: 'text-foreground', active: 'ring-2 ring-foreground/20 border-foreground/30' },
};

/**
 * Thẻ số liệu (KPI) dùng chung. Truyền `onClick` để biến thành bộ lọc bấm được
 * (kèm `active` để viền nổi bật thẻ đang chọn).
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  colorValue = false,
  onClick,
  active = false,
  loading = false,
  aside,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ElementType;
  tone?: StatTone;
  /** Tô màu cho chính con số theo `tone` (mặc định: chữ thường, chỉ icon có màu). */
  colorValue?: boolean;
  onClick?: () => void;
  active?: boolean;
  loading?: boolean;
  /** Phần phụ nằm bên phải thẻ (vd: Badge trạng thái). */
  aside?: React.ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  const interactive = typeof onClick === 'function';
  return (
    <Card
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        'border border-border bg-card shadow-xs transition-colors',
        interactive && 'cursor-pointer hover:border-primary/40',
        active && t.active,
        className,
      )}
    >
      <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
        {Icon && (
          <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', t.tile)}>
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">{label}</p>
          {loading ? (
            <Skeleton className="h-6 w-16 mt-1" />
          ) : (
            <p
              className={cn(
                'text-lg sm:text-xl font-bold tracking-tight truncate',
                colorValue ? t.value : 'text-foreground',
              )}
            >
              {value}
            </p>
          )}
          {hint && <p className="text-[11px] text-muted-foreground truncate">{hint}</p>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </CardContent>
    </Card>
  );
}

/** Lưới thẻ số liệu — cùng khoảng cách/số cột responsive ở mọi trang. */
export function StatGrid({
  cols = 4,
  className,
  children,
}: {
  cols?: 2 | 3 | 4 | 5 | 6 | 7;
  className?: string;
  children: React.ReactNode;
}) {
  const colClass: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-3',
    4: 'grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-2 lg:grid-cols-5',
    6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
    7: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7',
  };
  return <div className={cn('grid gap-2.5 sm:gap-3', colClass[cols], className)}>{children}</div>;
}

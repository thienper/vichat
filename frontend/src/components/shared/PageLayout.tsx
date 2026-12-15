import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Khung nội dung chuẩn của mọi trang dashboard (đặt ngay sau `<Topbar />`).
 *
 * Khung dashboard là `overflow-hidden` nên trang phải tự cuộn bên trong — đừng
 * tự viết lại `flex-1 overflow-y-auto p-… bg-…` ở từng page. Không giới hạn
 * `max-w` để mọi trang đều full chiều ngang như nhau.
 */
export function PageContainer({
  className,
  children,
  ...props
}: React.ComponentProps<'main'>) {
  return (
    <main
      className={cn(
        'flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5 bg-background text-foreground transition-colors duration-200',
        className,
      )}
      {...props}
    >
      {children}
    </main>
  );
}

/** Tiêu đề trang (tuỳ chọn) kèm icon + vùng nút thao tác bên phải. */
export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ElementType;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4', className)}>
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight truncate">{title}</h1>
          {description && (
            <p className="text-[11px] sm:text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-end flex-wrap">{actions}</div>}
    </div>
  );
}

/** Khung giới thiệu / ghi chú đầu trang (thay cho các hộp "bg-muted/40 p-3…" tự viết). */
export function InfoBanner({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  icon?: React.ElementType;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-xl border border-border bg-muted/40',
        className,
      )}
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {Icon && (
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        )}
        <div className="min-w-0">
          {title && <p className="text-xs font-semibold text-foreground">{title}</p>}
          {children && (
            <div className={cn('text-[11px] sm:text-xs text-muted-foreground leading-relaxed', title && 'mt-0.5')}>
              {children}
            </div>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

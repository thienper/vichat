import * as React from 'react';
import { AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Trạng thái rỗng thống nhất (danh sách trống, chưa có dữ liệu…). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  bare = false,
  className,
}: {
  icon?: React.ElementType;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  /** true = không bọc Card (dùng khi đã nằm trong 1 Card/bảng khác). */
  bare?: boolean;
  className?: string;
}) {
  const body = (
    <div className={cn('flex flex-col items-center text-center gap-2 py-10 px-4', className)}>
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="text-xs text-muted-foreground max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
  if (bare) return body;
  return (
    <Card className="border-border shadow-xs">
      <CardContent className="p-0">{body}</CardContent>
    </Card>
  );
}

/** Khung báo lỗi tải dữ liệu kèm nút "Thử lại". */
export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Card className={cn('border-destructive/30 bg-destructive/5 shadow-xs', className)}>
      <CardContent className="p-4 flex items-center gap-2 text-sm text-destructive">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span className="min-w-0">{message}</span>
        {onRetry && (
          <Button size="sm" variant="outline" className="ml-auto shrink-0" onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

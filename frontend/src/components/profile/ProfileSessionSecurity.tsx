'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Globe,
  Laptop,
  Loader2,
  LogOut,
  MapPin,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { UserSession } from '@/services/auth.service';

interface ProfileSessionSecurityProps {
  sessions: UserSession[];
  loading: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  revokingSessionId: string | null;
  deletingSessionId: string | null;
  deletingExpiredSessions: boolean;
  onRevokeSession: (session: UserSession) => Promise<void>;
  onDeleteExpiredSession: (session: UserSession) => Promise<void>;
  onDeleteAllExpiredSessions: () => Promise<void>;
  onLoadMore?: () => Promise<void>;
}

function formatRelativeTime(value?: string | null): string {
  if (!value) return 'Không xác định';
  try {
    const date = new Date(value);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;

    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return value;
  }
}

function getDeviceMeta(session: UserSession): {
  name: string;
  isMobile: boolean;
  icon: typeof Laptop;
} {
  const agent = session.userAgent || '';
  const isMobile = /android|iphone|ipad|mobile/i.test(agent);

  const browser = /edg\//i.test(agent)
    ? 'Microsoft Edge'
    : /chrome\//i.test(agent)
      ? 'Google Chrome'
      : /firefox\//i.test(agent)
        ? 'Firefox'
        : /safari\//i.test(agent)
          ? 'Safari'
          : 'Trình duyệt Web';

  const system = /windows/i.test(agent)
    ? 'Windows'
    : /android/i.test(agent)
      ? 'Android'
      : /iphone|ipad|ios/i.test(agent)
        ? 'iOS'
        : /mac os/i.test(agent)
          ? 'macOS'
          : /linux/i.test(agent)
            ? 'Linux'
            : 'Thiết bị không xác định';

  return {
    name: `${browser} trên ${system}`,
    isMobile,
    icon: isMobile ? Smartphone : Laptop,
  };
}

export function ProfileSessionSecurity({
  sessions,
  loading,
  hasMore = false,
  loadingMore = false,
  revokingSessionId,
  deletingSessionId,
  deletingExpiredSessions,
  onRevokeSession,
  onDeleteExpiredSession,
  onDeleteAllExpiredSessions,
  onLoadMore,
}: ProfileSessionSecurityProps) {
  const [sessionToRevoke, setSessionToRevoke] = useState<UserSession | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<UserSession | null>(null);
  const [confirmClearExpiredOpen, setConfirmClearExpiredOpen] = useState(false);

  const activeSessions = sessions.filter((s) => s.status === 'active' || s.isCurrent);
  const inactiveSessions = sessions.filter((s) => s.status !== 'active' && !s.isCurrent);
  const hasExpiredToDelete = inactiveSessions.some(
    (s) => s.canDelete || s.status === 'expired' || s.status === 'revoked'
  );

  return (
    <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
      <CardHeader className="border-b border-border/50 bg-muted/20 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-foreground">
                Thiết bị & Phiên đăng nhập
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Quản lý và kiểm soát các thiết bị đang đăng nhập tài khoản của bạn
              </CardDescription>
            </div>
          </div>

          {hasExpiredToDelete && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deletingExpiredSessions}
              onClick={() => setConfirmClearExpiredOpen(true)}
              className="h-8 gap-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              {deletingExpiredSessions ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Dọn dẹp phiên cũ
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="mt-2 text-xs font-medium text-muted-foreground">
              Đang tải danh sách thiết bị...
            </p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 py-10 text-center">
            <Monitor className="h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-semibold text-foreground">
              Chưa có dữ liệu phiên đăng nhập
            </p>
            <p className="text-xs text-muted-foreground">
              Các phiên đăng nhập của bạn sẽ xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active Sessions List */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Đang hoạt động ({activeSessions.length})
              </div>

              {activeSessions.map((session) => {
                const device = getDeviceMeta(session);
                const DeviceIcon = device.icon;
                const isRevoking = revokingSessionId === session.id;

                return (
                  <div
                    key={session.id}
                    className={`flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                      session.isCurrent
                        ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/15'
                        : 'border-border/70 bg-card hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          session.isCurrent
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <DeviceIcon className="h-5 w-5" />
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">
                            {device.name}
                          </span>
                          {session.isCurrent && (
                            <Badge
                              variant="outline"
                              className="h-5 border-emerald-500/40 bg-emerald-500/10 px-2 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300"
                            >
                              <span className="mr-1 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Thiết bị này
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-medium">
                          {session.ip && (
                            <span className="flex items-center gap-1">
                              <Globe className="h-3 w-3" />
                              {session.ip}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock3 className="h-3 w-3" />
                            {session.lastSeenAt
                              ? `Hoạt động ${formatRelativeTime(session.lastSeenAt)}`
                              : `Tạo ${formatRelativeTime(session.createdAt)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!session.isCurrent && session.canRevoke && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isRevoking}
                        onClick={() => setSessionToRevoke(session)}
                        className="h-8 shrink-0 rounded-lg text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive self-end sm:self-center"
                      >
                        {isRevoking ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5 mr-1" />
                        )}
                        Đăng xuất
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Expired / Inactive Sessions List */}
            {inactiveSessions.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-border/50">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Lịch sử phiên cũ ({inactiveSessions.length})
                </div>

                {inactiveSessions.map((session) => {
                  const device = getDeviceMeta(session);
                  const DeviceIcon = device.icon;
                  const isDeleting = deletingSessionId === session.id;

                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 p-3.5 text-muted-foreground opacity-75 transition-opacity hover:opacity-100"
                    >
                      <div className="flex items-center gap-3">
                        <DeviceIcon className="h-4 w-4 shrink-0" />
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-foreground">
                            {device.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {session.ip || 'IP không xác định'} •{' '}
                            {session.status === 'revoked' ? 'Đã thu hồi' : 'Đã hết hạn'}
                          </div>
                        </div>
                      </div>

                      {session.canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isDeleting}
                          onClick={() => setSessionToDelete(session)}
                          className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          title="Xóa phiên"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      )}
                    </div>
                  );
                })}

                {hasMore && onLoadMore && (
                  <div className="flex justify-center pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loadingMore}
                      onClick={onLoadMore}
                      className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
                    >
                      {loadingMore ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                      Xem thêm phiên cũ
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Confirmation Dialog for Revoking Session */}
      <AlertDialog
        open={Boolean(sessionToRevoke)}
        onOpenChange={(open) => !open && setSessionToRevoke(null)}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              Đăng xuất khỏi thiết bị này?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Thiết bị này sẽ bị ngắt kết nối ngay lập tức và cần đăng nhập lại để tiếp tục sử dụng.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-9 rounded-xl text-xs font-bold">
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (sessionToRevoke) {
                  onRevokeSession(sessionToRevoke);
                  setSessionToRevoke(null);
                }
              }}
              className="h-9 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs font-bold"
            >
              Đăng xuất
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation Dialog for Clearing All Expired Sessions */}
      <AlertDialog
        open={confirmClearExpiredOpen}
        onOpenChange={setConfirmClearExpiredOpen}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              Dọn dẹp toàn bộ phiên cũ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Toàn bộ lịch sử các phiên đăng nhập đã hết hạn hoặc đã thu hồi sẽ bị xóa vĩnh viễn khỏi danh sách.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-9 rounded-xl text-xs font-bold">
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDeleteAllExpiredSessions();
                setConfirmClearExpiredOpen(false);
              }}
              className="h-9 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
            >
              Xác nhận xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

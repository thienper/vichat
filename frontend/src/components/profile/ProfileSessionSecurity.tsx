'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Loader2,
  LogOut,
  MapPin,
  MonitorSmartphone,
  ShieldCheck,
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { UserSession } from '@/services/auth.service';

interface ProfileSessionSecurityProps {
  sessions: UserSession[];
  loading: boolean;
  revokingSessionId: string | null;
  deletingSessionId: string | null;
  deletingExpiredSessions: boolean;
  onRevokeSession: (session: UserSession) => Promise<void>;
  onDeleteExpiredSession: (session: UserSession) => Promise<void>;
  onDeleteAllExpiredSessions: () => Promise<void>;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getSessionDevice(session: UserSession): string {
  const agent = session.userAgent || '';
  const browser = /edg\//i.test(agent)
    ? 'Microsoft Edge'
    : /chrome\//i.test(agent)
      ? 'Google Chrome'
      : /firefox\//i.test(agent)
        ? 'Firefox'
        : /safari\//i.test(agent)
          ? 'Safari'
          : 'Trình duyệt không xác định';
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
            : 'thiết bị không xác định';
  return `${browser} trên ${system}`;
}

function getSessionStatus(session: UserSession): { label: string; className: string } {
  if (session.status === 'active') {
    return {
      label: 'Còn hiệu lực',
      className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (session.status === 'expired') {
    return {
      label: 'Đã hết hạn',
      className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    };
  }
  return {
    label: 'Đã đăng xuất',
    className: 'border-border bg-muted text-muted-foreground',
  };
}

export function ProfileSessionSecurity({
  sessions,
  loading,
  revokingSessionId,
  deletingSessionId,
  deletingExpiredSessions,
  onRevokeSession,
  onDeleteExpiredSession,
  onDeleteAllExpiredSessions,
}: ProfileSessionSecurityProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sessionPendingDeletion, setSessionPendingDeletion] = useState<UserSession | null>(null);
  const [confirmDeleteAllExpired, setConfirmDeleteAllExpired] = useState(false);
  const sortedSessions = [...sessions].sort((first, second) => {
    if (first.isCurrent !== second.isCurrent) return first.isCurrent ? -1 : 1;
    return new Date(second.lastSeenAt).getTime() - new Date(first.lastSeenAt).getTime();
  });
  const overviewSessions = sortedSessions.slice(0, 2);
  const expiredSessions = sortedSessions.filter((session) => session.canDelete);

  const handleDeleteExpiredSession = async (): Promise<void> => {
    if (!sessionPendingDeletion) return;
    await onDeleteExpiredSession(sessionPendingDeletion);
    setSessionPendingDeletion(null);
  };

  const handleDeleteAllExpiredSessions = async (): Promise<void> => {
    await onDeleteAllExpiredSessions();
    setConfirmDeleteAllExpired(false);
  };

  return (
    <>
      <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
        <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-extrabold">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Bảo mật phiên
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 sm:p-6">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-sm">
            <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Đang đăng nhập
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Chỉ hiển thị tóm tắt các phiên gần đây. Xem toàn bộ chi tiết ở bên dưới.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải lịch sử đăng nhập...
            </div>
          ) : sessions.length === 0 ? (
            <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs leading-relaxed text-muted-foreground">
              Chưa có lịch sử phiên đăng nhập để hiển thị.
            </div>
          ) : (
            <div className="space-y-2">
              {overviewSessions.map((session) => {
                const status = getSessionStatus(session);
                return (
                  <div key={session.id} className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 p-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <MonitorSmartphone className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-foreground">{getSessionDevice(session)}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {session.isCurrent ? 'Thiết bị hiện tại' : `Hoạt động: ${formatDateTime(session.lastSeenAt)}`}
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className={`shrink-0 ${status.className}`}>{status.label}</Badge>
                  </div>
                );
              })}
              <Button type="button" variant="outline" size="sm" className="mt-1 w-full" onClick={() => setDetailsOpen(true)}>
                Xem thêm ({sessions.length} phiên)
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[88vh] w-[calc(100vw-2rem)] !max-w-none gap-0 overflow-hidden p-0 sm:w-[min(1120px,calc(100vw-4rem))] sm:!max-w-none">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12 sm:px-7 sm:pr-14">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Danh sách phiên đăng nhập
                </DialogTitle>
                <DialogDescription className="mt-1">
                  Kiểm tra thiết bị, địa chỉ IP, thời hạn và đăng xuất các phiên còn hiệu lực.
                </DialogDescription>
              </div>
              {expiredSessions.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 border-destructive/35 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setConfirmDeleteAllExpired(true)}
                  disabled={deletingExpiredSessions}
                >
                  {deletingExpiredSessions ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Xóa {expiredSessions.length} phiên hết hạn
                </Button>
              )}
            </div>
          </DialogHeader>
          <div className="max-h-[calc(88vh-112px)] overflow-auto">
            <Table className="min-w-[1030px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Thiết bị</TableHead>
                  <TableHead>Địa chỉ IP</TableHead>
                  <TableHead>Đăng nhập</TableHead>
                  <TableHead>Hoạt động gần nhất</TableHead>
                  <TableHead>Hết hạn</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedSessions.map((session) => {
                  const status = getSessionStatus(session);
                  return (
                    <TableRow key={session.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex min-w-[185px] items-start gap-2">
                          <MonitorSmartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <div>
                            <div className="font-semibold text-foreground">{getSessionDevice(session)}</div>
                            {session.isCurrent && <span className="text-[11px] text-primary">Thiết bị hiện tại</span>}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{session.ip || 'Không xác định'}</span></TableCell>
                      <TableCell><span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{formatDateTime(session.createdAt)}</span></TableCell>
                      <TableCell>{formatDateTime(session.lastSeenAt)}</TableCell>
                      <TableCell>{session.status === 'active' ? formatDateTime(session.expiresAt) : '—'}</TableCell>
                      <TableCell><Badge variant="outline" className={status.className}>{status.label}</Badge></TableCell>
                      <TableCell className="text-right">
                        {session.canRevoke ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={revokingSessionId === session.id}
                            onClick={() => onRevokeSession(session)}
                          >
                            {revokingSessionId === session.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
                            Đăng xuất
                          </Button>
                        ) : session.canDelete ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="border-destructive/35 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            disabled={deletingSessionId === session.id}
                            onClick={() => setSessionPendingDeletion(session)}
                          >
                            {deletingSessionId === session.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Xóa
                          </Button>
                        ) : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(sessionPendingDeletion)}
        onOpenChange={(open) => !open && setSessionPendingDeletion(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa phiên đã hết hạn?</AlertDialogTitle>
            <AlertDialogDescription>
              Lịch sử của phiên này sẽ bị xóa vĩnh viễn. Thao tác không ảnh hưởng đến các phiên còn hiệu lực.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingSessionId !== null}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deletingSessionId !== null}
              onClick={handleDeleteExpiredSession}
            >
              {deletingSessionId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Xóa phiên
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmDeleteAllExpired}
        onOpenChange={(open) => !open && setConfirmDeleteAllExpired(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa toàn bộ phiên đã hết hạn?</AlertDialogTitle>
            <AlertDialogDescription>
              {expiredSessions.length} phiên đã hết hạn sẽ bị xóa vĩnh viễn. Các phiên còn hiệu lực vẫn được giữ nguyên.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingExpiredSessions}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deletingExpiredSessions}
              onClick={handleDeleteAllExpiredSessions}
            >
              {deletingExpiredSessions ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Xóa toàn bộ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

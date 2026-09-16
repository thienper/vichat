'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AuthService, UserProfile } from '@/services/auth.service';
import type { UserSession } from '@/services/auth.service';
import { ProfileAccountActions } from '@/components/profile/ProfileAccountActions';
import { ProfileAvatarEditor } from '@/components/profile/ProfileAvatarEditor';
import { ProfileSessionSecurity } from '@/components/profile/ProfileSessionSecurity';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Building2,
  CheckCircle2,
  Copy,
  Fingerprint,
  Loader2,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';

type CurrentUserProfile = UserProfile & {
  username?: string;
  avatarUrl?: string;
  tenant?: {
    id?: string;
    name?: string;
  };
};

const ROLE_LABELS: Record<string, { label: string; className: string }> = {
  ORGADMIN: {
    label: 'Chủ doanh nghiệp',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  ORG_ADMIN: {
    label: 'Chủ doanh nghiệp',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  ADMIN: {
    label: 'Quản trị viên',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  MANAGER: {
    label: 'Quản lý',
    className: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  STAFF: {
    label: 'Nhân viên',
    className: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
  USER: {
    label: 'Người dùng',
    className: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
};

function getCachedUser(): CurrentUserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getDisplayName(user: CurrentUserProfile | null): string {
  return user?.displayName || user?.username || user?.email || 'Người dùng ViChat';
}

function getTenantName(user: CurrentUserProfile | null): string {
  return user?.tenant?.name || user?.tenantName || 'Chưa có thông tin';
}

function getRoleBadge(role?: string): { label: string; className: string } {
  if (!role) {
    return {
      label: 'Chưa xác định',
      className: 'border-border bg-muted text-muted-foreground',
    };
  }

  const normalized = role.toUpperCase();
  return ROLE_LABELS[normalized] || {
    label: role,
    className: 'border-border bg-muted text-muted-foreground',
  };
}

function shortId(id?: string): string {
  if (!id) return 'Chưa có thông tin';
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}...${id.slice(-4)}`;
}

function InfoItem({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/25 p-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-primary ring-1 ring-border/70">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <div
          className={`break-words text-sm font-semibold text-foreground ${
            mono ? 'font-mono text-xs' : ''
          }`}
        >
          {value || 'Chưa có thông tin'}
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [user, setUser] = useState<CurrentUserProfile | null>(() => getCachedUser());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [deletingExpiredSessions, setDeletingExpiredSessions] = useState(false);

  const roleBadge = useMemo(() => getRoleBadge(user?.role), [user?.role]);
  const displayName = getDisplayName(user);

  const loadProfile = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const profile = await AuthService.validateSession();
      if (profile) {
        setUser(profile as CurrentUserProfile);
        try {
          setSessionsLoading(true);
          setSessions(await AuthService.getSessions());
        } catch (error) {
          setSessions([]);
          if (silent) toast.error(error instanceof Error ? error.message : 'Không thể tải lịch sử phiên');
        } finally {
          setSessionsLoading(false);
        }
        if (silent) toast.success('Đã cập nhật thông tin tài khoản');
      } else {
        setUser(null);
        setSessions([]);
      }
    } catch (err) {
      console.error('Failed to load current user profile', err);
      toast.error('Không thể tải thông tin tài khoản');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadProfile();
    });
  }, [loadProfile]);

  const handleCopyId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      toast.success('Đã sao chép ID tài khoản');
    } catch {
      toast.error('Không thể sao chép ID');
    }
  };

  const handleLogout = () => {
    AuthService.logout();
  };

  const handleProfileUpdated = (profile: UserProfile): void => {
    setUser(profile as CurrentUserProfile);
  };

  const handleRevokeSession = async (session: UserSession): Promise<void> => {
    if (session.isCurrent) {
      setRevokingSessionId(session.id);
      try {
        await AuthService.revokeSession(session.id).catch(() => undefined);
      } finally {
        await AuthService.logout();
      }
      return;
    }
    setRevokingSessionId(session.id);
    try {
      await AuthService.revokeSession(session.id);
      setSessions((current) =>
        current.map((item) =>
          item.id === session.id
            ? {
                ...item,
                status: 'revoked',
                revokedAt: new Date().toISOString(),
                canRevoke: false,
                canDelete: true,
              }
            : item
        )
      );
      toast.success('Đã đăng xuất phiên trên thiết bị này');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể đăng xuất phiên');
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleDeleteExpiredSession = async (session: UserSession): Promise<void> => {
    setDeletingSessionId(session.id);
    try {
      await AuthService.deleteExpiredSession(session.id);
      setSessions((current) => current.filter((item) => item.id !== session.id));
      toast.success('Đã xóa phiên đăng nhập');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa phiên đăng nhập');
    } finally {
      setDeletingSessionId(null);
    }
  };

  const handleDeleteAllExpiredSessions = async (): Promise<void> => {
    setDeletingExpiredSessions(true);
    try {
      const result = await AuthService.deleteAllExpiredSessions();
      setSessions((current) => current.filter((item) => item.status === 'active' && !item.canDelete));
      toast.success(result?.deletedCount ? `Đã xóa ${result.deletedCount} phiên hết hạn` : 'Đã xóa toàn bộ phiên hết hạn');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa các phiên hết hạn');
    } finally {
      setDeletingExpiredSessions(false);
    }
  };

  if (loading && !user) {
    return (
      <>
        <Topbar title="Thông tin cá nhân" />
        <div className="flex flex-1 items-center justify-center bg-background">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Đang tải thông tin tài khoản...
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="Thông tin cá nhân" />
      <div className="flex-1 overflow-y-auto bg-background p-3.5 text-foreground transition-colors duration-200 sm:p-5 md:p-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 sm:gap-5">
          <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <ProfileAvatarEditor
                    avatarUrl={user?.avatarUrl}
                    displayName={displayName}
                    hasManagedAvatar={Boolean(user?.hasManagedAvatar)}
                    onProfileUpdated={handleProfileUpdated}
                  />

                  <div className="min-w-0 space-y-2">
                    <div>
                      <h2 className="truncate text-xl font-extrabold tracking-normal text-foreground sm:text-2xl">
                        {displayName}
                      </h2>
                      <p className="truncate text-sm font-medium text-muted-foreground">
                        {user?.email || user?.phone || 'Tài khoản ViChat'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`${roleBadge.className} h-6 rounded-lg px-2.5 text-xs font-bold`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {roleBadge.label}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="h-6 rounded-lg border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Phiên hợp lệ
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row md:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => loadProfile(true)}
                    disabled={refreshing}
                    className="h-9 rounded-xl text-xs font-bold"
                  >
                    {refreshing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Làm mới
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleLogout}
                    className="h-9 rounded-xl text-xs font-bold"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="rounded-2xl border-border/80 bg-card shadow-xs lg:col-span-2">
              <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-extrabold">
                  <UserRound className="h-4 w-4 text-primary" />
                  Hồ sơ tài khoản
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6">
                <div className="sm:col-span-2">
                    <ProfileAccountActions
                      displayName={displayName}
                      phone={user?.phone}
                      onProfileUpdated={handleProfileUpdated}
                  />
                </div>
                <InfoItem icon={UserRound} label="Tên hiển thị" value={displayName} />
                <InfoItem icon={Mail} label="Email" value={user?.email} />
                <InfoItem icon={Phone} label="Số điện thoại" value={user?.phone} />
                <InfoItem icon={ShieldCheck} label="Vai trò" value={roleBadge.label} />
                <InfoItem icon={Building2} label="Doanh nghiệp" value={getTenantName(user)} />
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
                  <div className="mb-2 flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-primary ring-1 ring-border/70">
                      <Fingerprint className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        ID tài khoản
                      </div>
                      <div className="break-words font-mono text-xs font-semibold text-foreground">
                        {shortId(user?.id)}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!user?.id}
                    onClick={handleCopyId}
                    className="h-8 w-full rounded-lg text-xs font-bold"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Sao chép ID
                  </Button>
                </div>
              </CardContent>
            </Card>

            <ProfileSessionSecurity
              sessions={sessions}
              loading={sessionsLoading}
              revokingSessionId={revokingSessionId}
              deletingSessionId={deletingSessionId}
              deletingExpiredSessions={deletingExpiredSessions}
              onRevokeSession={handleRevokeSession}
              onDeleteExpiredSession={handleDeleteExpiredSession}
              onDeleteAllExpiredSessions={handleDeleteAllExpiredSessions}
            />
          </div>
        </div>
      </div>
    </>
  );
}

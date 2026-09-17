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
import { Card, CardContent } from '@/components/ui/card';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Fingerprint,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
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

const ROLE_METAS: Record<
  string,
  { label: string; className: string; icon: React.ElementType }
> = {
  ORGADMIN: {
    label: 'Chủ doanh nghiệp',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    icon: Crown,
  },
  ORG_ADMIN: {
    label: 'Chủ doanh nghiệp',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    icon: Crown,
  },
  ADMIN: {
    label: 'Quản trị viên',
    className: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    icon: ShieldCheck,
  },
  MANAGER: {
    label: 'Quản lý vận hành',
    className: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    icon: Shield,
  },
  STAFF: {
    label: 'Nhân viên tư vấn',
    className: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    icon: User,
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
  return user?.displayName || user?.username || user?.email || 'Người dùng VieChat';
}

function getTenantName(user: CurrentUserProfile | null): string {
  return user?.tenant?.name || user?.tenantName || 'VieChat Workspace';
}

function getRoleMeta(role?: string) {
  if (!role) {
    return {
      label: 'Nhân viên',
      className: 'border-border bg-muted text-muted-foreground',
      icon: User,
    };
  }
  const normalized = role.toUpperCase();
  return (
    ROLE_METAS[normalized] || {
      label: role,
      className: 'border-border bg-muted text-muted-foreground',
      icon: User,
    }
  );
}

function shortId(id?: string): string {
  if (!id) return '';
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}...${id.slice(-4)}`;
}

export default function ProfilePage() {
  const [user, setUser] = useState<CurrentUserProfile | null>(() => getCachedUser());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMoreSessions, setLoadingMoreSessions] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [deletingExpiredSessions, setDeletingExpiredSessions] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const roleMeta = useMemo(() => getRoleMeta(user?.role), [user?.role]);
  const RoleIcon = roleMeta.icon;
  const displayName = getDisplayName(user);
  const tenantName = getTenantName(user);

  const loadProfile = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const profile = await AuthService.validateSession();
      if (profile) {
        setUser(profile as CurrentUserProfile);
        try {
          setSessionsLoading(true);
          const result = await AuthService.getSessions();
          setSessions(result.sessions);
          setNextCursor(result.nextCursor);
        } catch (error) {
          setSessions([]);
          setNextCursor(null);
          if (silent)
            toast.error(error instanceof Error ? error.message : 'Không thể tải phiên đăng nhập');
        } finally {
          setSessionsLoading(false);
        }
        if (silent) toast.success('Đã làm mới thông tin tài khoản');
      } else {
        setUser(null);
        setSessions([]);
        setNextCursor(null);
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
      setCopiedId(true);
      toast.success('Đã sao chép ID tài khoản');
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error('Không thể sao chép ID');
    }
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
      setSessions((current) =>
        current.filter((item) => item.status === 'active' && !item.canDelete)
      );
      setNextCursor(null);
      toast.success(
        result?.deletedCount
          ? `Đã xóa ${result.deletedCount} phiên hết hạn`
          : 'Đã xóa toàn bộ phiên hết hạn'
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa các phiên hết hạn');
    } finally {
      setDeletingExpiredSessions(false);
    }
  };

  const handleLoadMoreSessions = async (): Promise<void> => {
    if (!nextCursor || loadingMoreSessions) return;
    setLoadingMoreSessions(true);
    try {
      const result = await AuthService.getSessions({ cursor: nextCursor });
      setSessions((current) => [...current, ...result.sessions]);
      setNextCursor(result.nextCursor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể tải thêm phiên');
    } finally {
      setLoadingMoreSessions(false);
    }
  };

  if (loading && !user) {
    return (
      <>
        <Topbar title="Thông tin cá nhân" />
        <div className="flex flex-1 items-center justify-center bg-background">
          <div className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm font-semibold text-foreground">
              Đang tải dữ liệu hồ sơ...
            </span>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="Thông tin cá nhân" />

      <div className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/50 p-4 transition-colors duration-200 sm:p-6 lg:p-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* ── 1. HERO PROFILE CARD (Executive Banner Style) ──             */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <Card className="overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card via-card to-card/90 shadow-sm">
            {/* Top subtle decorative accent bar */}
            <div className="h-2 w-full bg-gradient-to-r from-primary via-primary/80 to-amber-500/80" />

            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                {/* Left: Avatar & Identity details */}
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <ProfileAvatarEditor
                    avatarUrl={user?.avatarUrl}
                    displayName={displayName}
                    hasManagedAvatar={Boolean(user?.hasManagedAvatar)}
                    onProfileUpdated={handleProfileUpdated}
                  />

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                        {displayName}
                      </h1>
                      <Badge
                        variant="outline"
                        className={`${roleMeta.className} h-6 rounded-lg px-2.5 text-xs font-bold gap-1 shadow-2xs`}
                      >
                        <RoleIcon className="h-3.5 w-3.5" />
                        {roleMeta.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground font-medium">
                      {user?.email && (
                        <span className="flex items-center gap-1.5 text-foreground/80">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                          {user.email}
                        </span>
                      )}

                      <span className="flex items-center gap-1.5 text-foreground/80">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        {tenantName}
                      </span>

                      {user?.id && (
                        <button
                          type="button"
                          onClick={handleCopyId}
                          className="group inline-flex items-center gap-1 rounded-md bg-muted/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                          title="Click để sao chép ID tài khoản"
                        >
                          <Fingerprint className="h-3 w-3 text-primary" />
                          <span>ID: {shortId(user.id)}</span>
                          {copiedId ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Quick Tools */}
                <div className="flex items-center gap-2.5 self-start md:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => loadProfile(true)}
                    disabled={refreshing}
                    className="h-9 gap-1.5 rounded-xl border-border/80 text-xs font-bold text-foreground shadow-2xs hover:bg-muted/80"
                  >
                    {refreshing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Làm mới
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* ── 2. EDIT PROFILE & PASSWORD SECTION (Side-by-Side) ──        */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <ProfileAccountActions
            displayName={displayName}
            email={user?.email}
            phone={user?.phone}
            roleLabel={roleMeta.label}
            tenantName={tenantName}
            onProfileUpdated={handleProfileUpdated}
          />

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* ── 3. SESSION & DEVICE SECURITY SECTION ──                     */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <ProfileSessionSecurity
            sessions={sessions}
            loading={sessionsLoading}
            hasMore={nextCursor !== null}
            loadingMore={loadingMoreSessions}
            revokingSessionId={revokingSessionId}
            deletingSessionId={deletingSessionId}
            deletingExpiredSessions={deletingExpiredSessions}
            onRevokeSession={handleRevokeSession}
            onDeleteExpiredSession={handleDeleteExpiredSession}
            onDeleteAllExpiredSessions={handleDeleteAllExpiredSessions}
            onLoadMore={handleLoadMoreSessions}
          />
        </div>
      </div>
    </>
  );
}

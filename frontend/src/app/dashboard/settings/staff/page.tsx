'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import Topbar from '@/components/layout/Topbar';
import ConfirmModal from '@/components/common/ConfirmModal';
import PlatformLogo from '@/components/common/PlatformLogo';
import toast from 'react-hot-toast';
import {
  StaffService,
  StaffMember,
  StaffQuota,
  CreateStaffDto,
  UpdateStaffDto,
} from '@/services/staff.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import StaffPermissionsModal from '@/components/staff/StaffPermissionsModal';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  Shield,
  X,
  Check,
  Info,
  Loader2,
  Lock,
  Unlock,
  KeyRound,
  Copy,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Users as UsersIcon,
  Network,
  Mail,
  MoreVertical,
  Crown,
  ShieldCheck,
  User,
  Phone,
  MessageSquare,
  UserCheck,
  Send,
  Sparkles,
} from 'lucide-react';

type RoleFilter = 'all' | 'orgadmin' | 'manager' | 'staff';
type StatusFilter = 'all' | 'active' | 'inactive';

interface CurrentUser {
  id?: string;
  role?: string;
}

const ROLE_CONFIG: Record<
  string,
  { label: string; bg: string; border: string; text: string; icon: React.ComponentType<{ className?: string }> }
> = {
  orgadmin: {
    label: 'Chủ DN',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200/80 dark:border-amber-800/50',
    text: 'text-amber-700 dark:text-amber-300',
    icon: Crown,
  },
  org_admin: {
    label: 'Chủ DN',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200/80 dark:border-amber-800/50',
    text: 'text-amber-700 dark:text-amber-300',
    icon: Crown,
  },
  admin: {
    label: 'Chủ DN',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200/80 dark:border-amber-800/50',
    text: 'text-amber-700 dark:text-amber-300',
    icon: Crown,
  },
  manager: {
    label: 'Quản lý',
    bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    border: 'border-indigo-200/80 dark:border-indigo-800/50',
    text: 'text-indigo-700 dark:text-indigo-300',
    icon: ShieldCheck,
  },
  staff: {
    label: 'Nhân viên',
    bg: 'bg-slate-100 dark:bg-slate-800/60',
    border: 'border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    icon: User,
  },
  agent: {
    label: 'Nhân viên',
    bg: 'bg-slate-100 dark:bg-slate-800/60',
    border: 'border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    icon: User,
  },
  user: {
    label: 'Nhân viên',
    bg: 'bg-slate-100 dark:bg-slate-800/60',
    border: 'border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    icon: User,
  },
};

function getRoleBadge(role?: string) {
  if (!role) return ROLE_CONFIG.staff;
  const key = role.toLowerCase().replace(/[-_]/g, '');
  if (ROLE_CONFIG[key]) return ROLE_CONFIG[key];
  if (key.includes('admin')) return ROLE_CONFIG.orgadmin;
  if (key.includes('manage')) return ROLE_CONFIG.manager;
  return ROLE_CONFIG.staff;
}

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Tạo tài khoản',
  UPDATE: 'Cập nhật thông tin',
  TOGGLE_ACTIVE: 'Khóa / Mở tài khoản',
  RESET_PASSWORD: 'Đặt lại mật khẩu',
  SOFT_DELETE: 'Xóa mềm',
  RESTORE: 'Khôi phục',
  HARD_DELETE: 'Xóa vĩnh viễn',
  ROLE_CHANGE: 'Thay đổi vai trò',
  CHANNEL_ACCESS_CHANGED: 'Cập nhật quyền kênh',
  INVITE: 'Mời qua email',
  RESEND_INVITE: 'Gửi lại lời mời',
  ACTIVATE: 'Kích hoạt tài khoản',
};

const AVATAR_GRADIENTS = [
  'from-violet-500 to-indigo-600',
  'from-blue-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-fuchsia-500 to-purple-600',
];

function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[index];
}

function getCurrentUser(): CurrentUser {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function StaffPage() {
  const me = useMemo(getCurrentUser, []);
  const myRole = (me.role || '').toLowerCase();
  const isOrgAdmin = myRole === 'orgadmin';
  const canManage = isOrgAdmin || myRole === 'manager';

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [quota, setQuota] = useState<StaffQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StaffMember | null>(null);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [auditTarget, setAuditTarget] = useState<StaffMember | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StaffMember | null>(null);
  const [resetPwdPlain, setResetPwdPlain] = useState<string | null>(null);
  const [channelAccessTarget, setChannelAccessTarget] = useState<StaffMember | null>(null);
  const [permissionsTarget, setPermissionsTarget] = useState<StaffMember | null>(null);

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const params: { search?: string; role?: 'orgadmin' | 'manager' | 'staff'; status?: 'active' | 'inactive' } = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const [list, q] = await Promise.all([
        StaffService.list(params),
        StaffService.getQuota().catch(() => null),
      ]);
      setStaff(list);
      setQuota(q);
    } catch (err) {
      console.error(err);
      toast.error((err as Error).message || 'Không tải được danh sách nhân viên');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    const t = setTimeout(() => loadAll(true), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter, statusFilter]);

  // ─── Action handlers ──────────────────────────────────────────

  const handleToggleActive = async (member: StaffMember) => {
    const next = member.isActive ? 'Tạm khóa' : 'Kích hoạt';
    if (!confirm(`Bạn có chắc muốn ${next} tài khoản "${member.username}"?`)) return;
    try {
      const updated = await StaffService.toggleActive(member.id);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      toast.success(`${next} thành công`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleResetPassword = async (mode: 'generate' | 'manual', pwd?: string) => {
    if (!resetTarget) return;
    try {
      const res = await StaffService.resetPassword(
        resetTarget.id,
        mode === 'generate' ? { generateOnly: true } : { newPassword: pwd! },
      );
      setResetPwdPlain(res.newPassword);
      toast.success('Đặt lại mật khẩu thành công');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await StaffService.hardDelete(confirmDelete.id);
      setStaff((prev) => prev.filter((s) => s.id !== confirmDelete.id));
      toast.success('Đã xóa vĩnh viễn nhân viên');
      setConfirmDelete(null);
      StaffService.getQuota().then(setQuota).catch(() => undefined);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleSoftDelete = async (member: StaffMember) => {
    if (!confirm(`Xóa mềm "${member.username}"? Tài khoản sẽ bị vô hiệu nhưng có thể khôi phục.`)) return;
    try {
      const updated = await StaffService.softDelete(member.id);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      StaffService.getQuota().then(setQuota).catch(() => undefined);
      toast.success('Đã xóa mềm nhân viên');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleRestore = async (member: StaffMember) => {
    try {
      const updated = await StaffService.restore(member.id);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      StaffService.getQuota().then(setQuota).catch(() => undefined);
      toast.success('Đã khôi phục nhân viên');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleResendInvite = async (member: StaffMember) => {
    try {
      const res = await StaffService.resendInvite(member.id);
      if (res.emailSent) {
        toast.success(`Đã gửi lại link kích hoạt tới ${member.email}`);
      } else {
        toast.error('Gửi email thất bại, vui lòng thử lại sau');
      }
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const canAssignChannels = (member: StaffMember): boolean => {
    if (member.role === 'orgadmin') return false;
    if (member.id === me.id) return false;
    if (isOrgAdmin) return true;
    if (myRole === 'manager' && member.role === 'staff') return true;
    return false;
  };

  const canAssignPermissions = (member: StaffMember): boolean => {
    if (member.role === 'orgadmin') return false;
    if (member.id === me.id) return false;
    if (isOrgAdmin) return true;
    if (myRole === 'manager' && member.role === 'staff') return true;
    return false;
  };

  const activeCount = useMemo(() => staff.filter((s) => s.isActive).length, [staff]);
  const inactiveCount = useMemo(() => staff.filter((s) => !s.isActive).length, [staff]);

  if (!canManage) {
    return (
      <>
        <Topbar title="Quản lý Nhân viên" />
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center max-w-md mx-auto shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              Bạn không có quyền truy cập trang này
            </h3>
            <p className="text-xs text-slate-500 mt-1.5">
              Chỉ Chủ doanh nghiệp hoặc Quản lý mới có thể quản lý danh sách nhân viên.
            </p>
          </div>
        </div>
      </>
    );
  }

  // Quota display logic
  const isUnlimited = !quota || quota.max <= 0 || quota.max === -1;
  const quotaPercent = isUnlimited ? 0 : Math.min(100, Math.max(0, quota.percent));
  const quotaBarColor =
    quotaPercent >= 100
      ? 'bg-red-500'
      : quotaPercent >= 80
        ? 'bg-amber-500'
        : 'bg-gradient-to-r from-primary-500 to-indigo-500';

  return (
    <>
      <Topbar title="Quản lý Nhân viên" />
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 select-none bg-slate-50/50">

        {/* ── Quota & KPI Overview Card ────────────────────────── */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">

            {/* Left info */}
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-50 to-indigo-50 text-primary-600 border border-primary-100/80 flex items-center justify-center shrink-0 shadow-2xs">
                <UsersIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">
                    Hạn mức & Đội ngũ nhân viên
                  </span>
                  {isUnlimited ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-500" /> Gói không giới hạn
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                      Còn lại {quota.remaining} vị trí
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {isUnlimited ? (
                    <>
                      Đang có <strong className="text-slate-800 font-semibold">{staff.length}</strong> nhân viên trong doanh nghiệp của bạn.
                    </>
                  ) : (
                    <>
                      Đang dùng <strong className="text-slate-800 font-semibold">{quota.current}</strong> / {quota.max} nhân viên.
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Right KPI Badges & Progress */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 w-full lg:w-auto">

              {/* Mini stats chips */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                <div className="px-3 py-1.5 rounded-xl bg-slate-100/80 border border-slate-200/60 text-slate-700 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Tổng: <strong className="text-slate-900">{staff.length}</strong></span>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Hoạt động: <strong>{activeCount}</strong></span>
                </div>
                {inactiveCount > 0 && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Tạm khóa: <strong>{inactiveCount}</strong></span>
                  </div>
                )}
              </div>

              {/* Progress bar (if not unlimited) */}
              {!isUnlimited && (
                <div className="w-full sm:w-48 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
                    <span>Sử dụng</span>
                    <span>{quotaPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full ${quotaBarColor} transition-all duration-500`}
                      style={{ width: `${quotaPercent}%` }}
                    />
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>

        {/* ── Search + Filters + Actions ──────────────────────── */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên, username, email, SĐT…"
                className="pl-9 pr-8 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-medium w-full sm:w-80 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition shadow-2xs"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Role Filter */}
            <div className="relative">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-primary-500 transition shadow-2xs cursor-pointer appearance-none pr-8"
              >
                <option value="all">Mọi vai trò</option>
                <option value="orgadmin">👑 Chủ DN</option>
                <option value="manager">🛡️ Quản lý</option>
                <option value="staff">👤 Nhân viên</option>
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                ▾
              </div>
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="px-3.5 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-primary-500 transition shadow-2xs cursor-pointer appearance-none pr-8"
              >
                <option value="all">Mọi trạng thái</option>
                <option value="active">🟢 Đang hoạt động</option>
                <option value="inactive">🔒 Tạm khóa / Xóa mềm</option>
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                ▾
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="w-9 h-9 rounded-xl border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition cursor-pointer shrink-0 shadow-2xs active:scale-95"
              title="Làm mới danh sách"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary-600' : ''}`} />
            </button>
          </div>

          {/* Add Staff Button */}
          <button
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-primary-600 via-primary-500 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center justify-center gap-2 shrink-0"
          >
            <UserPlus className="w-4 h-4" /> Thêm nhân viên
          </button>
        </div>

        {/* ── Table Card ────────────────────────────────────────── */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Nhân viên</th>
                  <th className="py-3.5 px-5">Liên hệ</th>
                  <th className="py-3.5 px-5">Vai trò</th>
                  <th className="py-3.5 px-5">Đang xử lý</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right pr-6">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-400 font-medium">
                      <Loader2 className="w-6 h-6 animate-spin inline-block mr-2 text-primary-500" />
                      <span>Đang tải danh sách nhân viên...</span>
                    </td>
                  </tr>
                ) : staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                        <UsersIcon className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-700">Chưa có nhân viên nào</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {search || roleFilter !== 'all' || statusFilter !== 'all'
                          ? 'Không tìm thấy kết quả phù hợp với bộ lọc.'
                          : 'Nhấn "+ Thêm nhân viên" để bắt đầu mời hoặc tạo tài khoản mới.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  staff.map((s) => (
                    <StaffRow
                      key={s.id}
                      member={s}
                      isMe={s.id === me.id}
                      myRole={myRole}
                      onEdit={() => setEditTarget(s)}
                      onToggleActive={() => handleToggleActive(s)}
                      onResetPwd={() => {
                        setResetPwdPlain(null);
                        setResetTarget(s);
                      }}
                      onSoftDelete={() => handleSoftDelete(s)}
                      onRestore={() => handleRestore(s)}
                      onHardDelete={() => setConfirmDelete(s)}
                      onViewAudit={() => setAuditTarget(s)}
                      onResendInvite={() => handleResendInvite(s)}
                      onAssignChannels={
                        canAssignChannels(s)
                          ? () => setChannelAccessTarget(s)
                          : undefined
                      }
                      onAssignPermissions={
                        canAssignPermissions(s)
                          ? () => setPermissionsTarget(s)
                          : undefined
                      }
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ─── Create modal ─────────────────────────────────────── */}
      {createOpen && (
        <CreateStaffModal
          quota={quota}
          isOrgAdmin={isOrgAdmin}
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => {
            setStaff((prev) => [...prev, created]);
            StaffService.getQuota().then(setQuota).catch(() => undefined);
            setCreateOpen(false);
          }}
        />
      )}

      {/* ─── Edit modal ───────────────────────────────────────── */}
      {editTarget && (
        <EditStaffModal
          target={editTarget}
          isOrgAdmin={isOrgAdmin}
          isSelf={editTarget.id === me.id}
          onClose={() => setEditTarget(null)}
          onUpdated={(updated) => {
            setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
            setEditTarget(null);
          }}
        />
      )}

      {/* ─── Reset password modal ─────────────────────────────── */}
      {resetTarget && (
        <ResetPasswordModal
          target={resetTarget}
          onClose={() => {
            setResetTarget(null);
            setResetPwdPlain(null);
          }}
          onSubmit={handleResetPassword}
          generatedPwd={resetPwdPlain}
        />
      )}

      {/* ─── Audit log modal ──────────────────────────────────── */}
      {auditTarget && (
        <AuditLogModal target={auditTarget} onClose={() => setAuditTarget(null)} />
      )}

      {/* ─── Channel access modal ─────────────────────────────── */}
      {channelAccessTarget && (
        <ChannelAccessModal
          target={channelAccessTarget}
          onClose={() => setChannelAccessTarget(null)}
        />
      )}

      {/* ─── Permissions modal ─────────────────────────────────── */}
      {permissionsTarget && (
        <StaffPermissionsModal
          staff={permissionsTarget}
          onClose={() => setPermissionsTarget(null)}
          onSuccess={() => {
            loadAll(true);
            setPermissionsTarget(null);
          }}
        />
      )}

      {/* ─── Hard delete confirm ──────────────────────────────── */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        title="Xóa vĩnh viễn nhân viên"
        description={
          confirmDelete
            ? `Hành động này KHÔNG THỂ HOÀN TÁC. Tài khoản "${confirmDelete.username}" (${confirmDelete.email}) sẽ bị xóa vĩnh viễn cùng toàn bộ dữ liệu phiên đăng nhập.`
            : ''
        }
        confirmText="Xóa vĩnh viễn"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
}

// ─── Row component ─────────────────────────────────────────────

function StaffRow({
  member,
  isMe,
  myRole,
  onEdit,
  onToggleActive,
  onResetPwd,
  onSoftDelete,
  onRestore,
  onHardDelete,
  onViewAudit,
  onResendInvite,
  onAssignChannels,
  onAssignPermissions,
}: {
  member: StaffMember;
  isMe: boolean;
  myRole: string;
  onEdit: () => void;
  onToggleActive: () => void;
  onResetPwd: () => void;
  onSoftDelete: () => void;
  onRestore: () => void;
  onHardDelete: () => void;
  onViewAudit: () => void;
  onResendInvite: () => void;
  onAssignChannels?: () => void;
  onAssignPermissions?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const roleMeta = getRoleBadge(member?.role);
  const RoleIcon = roleMeta.icon;

  const isOrgAdmin = myRole === 'orgadmin';
  const canEdit = !isMe && (isOrgAdmin || (myRole === 'manager' && member.role === 'staff'));
  const canToggle = !isMe && canEdit;
  const canSoft = isOrgAdmin && !isMe && member.role !== 'orgadmin';
  const canHard = isOrgAdmin && !isMe && member.role !== 'orgadmin' && !member.isActive;
  const canReset = !isMe && canEdit;
  const isPendingInvite = !member.activatedAt && !member.isActive;

  // Close dropdown on click outside
  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const nameInitial = (member.displayName || member.username || '?').charAt(0).toUpperCase();
  const avatarBg = getAvatarGradient(member.username || member.email || 'user');

  const copyEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(member.email);
    toast.success('Đã sao chép email');
  };

  return (
    <tr className="hover:bg-slate-50/70 transition-colors group">

      {/* 1. Nhân viên Info */}
      <td className="py-3.5 px-5">
        <div className="flex items-center gap-3">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.displayName || member.username}
              className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-2xs border border-slate-200/80"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.nextElementSibling) {
                  (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
                }
              }}
            />
          ) : null}
          <div
            className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${avatarBg} text-white text-xs font-bold items-center justify-center shrink-0 shadow-2xs ${member.avatarUrl ? 'hidden' : 'flex'
              }`}
          >
            {nameInitial}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-800 truncate flex items-center gap-1.5">
              <span>{member.displayName || member.username}</span>
              {isMe && (
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-1.5 py-0.2 rounded-md">
                  Bạn
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">@{member.username}</div>
          </div>
        </div>
      </td>

      {/* 2. Email / SĐT */}
      <td className="py-3.5 px-5">
        <div className="flex items-center gap-1.5 group/email">
          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-700 font-medium truncate max-w-[200px]" title={member.email}>
            {member.email}
          </span>
          <button
            onClick={copyEmail}
            className="opacity-0 group-hover/email:opacity-100 text-slate-400 hover:text-slate-700 p-0.5 transition cursor-pointer"
            title="Sao chép email"
          >
            <Copy className="w-3 h-3" />
          </button>
        </div>
        {member.phone ? (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
            <Phone className="w-3 h-3 shrink-0" />
            <span>{member.phone}</span>
          </div>
        ) : (
          <div className="text-[11px] text-slate-300 mt-0.5 font-mono">—</div>
        )}
      </td>

      {/* 3. Vai trò Badge & Phân quyền riêng */}
      <td className="py-3.5 px-5">
        <div className="flex flex-col items-start gap-1">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${roleMeta.bg} ${roleMeta.border} ${roleMeta.text}`}
          >
            <RoleIcon className="w-3 h-3" />
            <span>{roleMeta.label}</span>
          </span>
          {member.permissions && member.permissions.length > 0 && member.role !== 'orgadmin' && (
            <button
              onClick={onAssignPermissions}
              disabled={!onAssignPermissions}
              className="text-[10px] font-medium text-sky-700 bg-sky-50 border border-sky-200/80 px-1.5 py-0.5 rounded-md hover:bg-sky-100 transition inline-flex items-center gap-1 cursor-pointer disabled:cursor-default"
              title="Nhấp để cấu hình phân quyền tính năng"
            >
              <Shield className="w-2.5 h-2.5 text-sky-600" />
              <span>{member.permissions.length} quyền riêng</span>
            </button>
          )}
        </div>
      </td>

      {/* 4. Đang xử lý (Workload) */}
      <td className="py-3.5 px-5">
        <div className="flex items-center gap-2">
          <div
            className="px-2 py-1 rounded-lg bg-slate-100/70 border border-slate-200/60 text-slate-600 text-[11px] font-medium flex items-center gap-1"
            title="Số hội thoại đang gán cho nhân viên này"
          >
            <MessageSquare className="w-3 h-3 text-primary-500" />
            <span><strong>{member.workload?.assignedConversations ?? 0}</strong> chat</span>
          </div>
          <div
            className="px-2 py-1 rounded-lg bg-slate-100/70 border border-slate-200/60 text-slate-600 text-[11px] font-medium flex items-center gap-1"
            title="Số khách hàng đang phụ trách"
          >
            <UserCheck className="w-3 h-3 text-indigo-500" />
            <span><strong>{member.workload?.assignedCustomers ?? 0}</strong> khách</span>
          </div>
        </div>
      </td>

      {/* 5. Trạng thái */}
      <td className="py-3.5 px-5">
        {member.isActive ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-[11px] font-semibold">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
            </span>
            <span>Hoạt động</span>
          </span>
        ) : isPendingInvite ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/70 text-amber-700 text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Chờ kích hoạt</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>Đã tạm khóa</span>
          </span>
        )}
      </td>

      {/* 6. Thao tác Actions */}
      <td className="py-3.5 px-5 text-right pr-6">
        <div className="flex items-center justify-end gap-1.5">

          {/* Quick Edit */}
          {canEdit && (
            <button
              onClick={onEdit}
              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-primary-600 hover:border-primary-200 flex items-center justify-center transition cursor-pointer shadow-2xs"
              title="Chỉnh sửa thông tin"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Quick Channel Access */}
          {onAssignChannels && (
            <button
              onClick={onAssignChannels}
              className="w-8 h-8 rounded-lg border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 flex items-center justify-center transition cursor-pointer shadow-2xs"
              title="Phân quyền truy cập kênh"
            >
              <Network className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Quick Permission Access */}
          {onAssignPermissions && (
            <button
              onClick={onAssignPermissions}
              className="w-8 h-8 rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 flex items-center justify-center transition cursor-pointer shadow-2xs"
              title="Phân quyền tính năng / Menu tabs"
            >
              <Shield className="w-3.5 h-3.5" />
            </button>
          )}

          {/* More actions dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shadow-2xs"
              title="Thao tác khác"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-9 w-48 bg-white border border-slate-200/90 rounded-xl shadow-xl py-1 z-30 animate-in fade-in-50 zoom-in-95 duration-100 text-left">

                {/* Reset Password */}
                {canReset && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onResetPwd();
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <span>Đặt lại mật khẩu</span>
                  </button>
                )}

                {/* Resend Invite */}
                {isPendingInvite && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onResendInvite();
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-primary-600 hover:bg-primary-50 flex items-center gap-2 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Gửi lại lời mời</span>
                  </button>
                )}

                {/* Lock / Unlock */}
                {canToggle && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleActive();
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                  >
                    {member.isActive ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                        <span className="text-amber-700">Tạm khóa tài khoản</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-700">Kích hoạt tài khoản</span>
                      </>
                    )}
                  </button>
                )}

                {/* View Audit */}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onViewAudit();
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                  <span>Lịch sử thao tác</span>
                </button>

                {/* Soft delete / Restore */}
                {canSoft && (
                  <div className="border-t border-slate-100 my-1 pt-1">
                    {member.isActive ? (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onSoftDelete();
                        }}
                        className="w-full px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-amber-500" />
                        <span>Xóa mềm (vô hiệu)</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onRestore();
                        }}
                        className="w-full px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Khôi phục tài khoản</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Hard delete */}
                {canHard && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onHardDelete();
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    <span>Xóa vĩnh viễn</span>
                  </button>
                )}

              </div>
            )}
          </div>

        </div>
      </td>
    </tr>
  );
}

// ─── Create modal ─────────────────────────────────────────────

function CreateStaffModal({
  quota,
  isOrgAdmin,
  onClose,
  onCreated,
}: {
  quota: StaffQuota | null;
  isOrgAdmin: boolean;
  onClose: () => void;
  onCreated: (s: StaffMember) => void;
}) {
  const [tab, setTab] = useState<'direct' | 'invite'>('direct');

  return (
    <ModalShell onClose={onClose} title="Thêm nhân viên mới" icon={<UserPlus className="w-5 h-5" />}>
      {/* Tab switcher */}
      <div className="px-6 pt-4 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-1.5 bg-slate-100/90 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab('direct')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${tab === 'direct'
                ? 'bg-white text-primary-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
              }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Tạo trực tiếp</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('invite')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${tab === 'invite'
                ? 'bg-white text-primary-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
              }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Mời qua email</span>
          </button>
        </div>
      </div>
      {tab === 'direct' ? (
        <DirectCreateTab
          quota={quota}
          isOrgAdmin={isOrgAdmin}
          onClose={onClose}
          onCreated={onCreated}
        />
      ) : (
        <InviteTab
          quota={quota}
          isOrgAdmin={isOrgAdmin}
          onClose={onClose}
        />
      )}
    </ModalShell>
  );
}

// ─── Channel picker dùng chung cho cả 2 tab ──────────────────

function ChannelAccessPicker({
  channels,
  selected,
  onChange,
  label = 'Phân quyền truy cập kênh (tuỳ chọn)',
  hint,
}: {
  channels: ChannelItem[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  label?: string;
  hint?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  if (channels.length === 0) return null;

  return (
    <div className="border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 hover:bg-slate-100/80 text-xs font-bold text-slate-700 transition cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Network className="w-3.5 h-3.5 text-violet-600" />
          {label}
        </span>
        <span className="text-[11px] text-slate-500 font-semibold bg-white border border-slate-200 px-2 py-0.5 rounded-full">
          {selected.size}/{channels.length} đã chọn {expanded ? '▲' : '▼'}
        </span>
      </button>
      {expanded && (
        <div className="p-3 max-h-48 overflow-y-auto space-y-1.5 bg-white">
          {hint && (
            <p className="text-[11px] text-slate-500 italic pb-1">{hint}</p>
          )}
          {channels.map((c) => {
            const checked = selected.has(c.id);
            return (
              <label
                key={c.id}
                className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition ${checked
                    ? 'border-primary-500 bg-primary-50/40'
                    : 'border-slate-200/80 hover:bg-slate-50'
                  }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = new Set(selected);
                    if (next.has(c.id)) next.delete(c.id);
                    else next.add(c.id);
                    onChange(next);
                  }}
                  className="w-4 h-4 text-primary-500 rounded focus:ring-primary-400 cursor-pointer"
                />
                <PlatformLogo platform={c.platform} size="xs" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">{c.name}</div>
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">
                  {c.platform}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Tab 1: Tạo trực tiếp ──────────────────────────────────────

function DirectCreateTab({
  quota,
  isOrgAdmin,
  onClose,
  onCreated,
}: {
  quota: StaffQuota | null;
  isOrgAdmin: boolean;
  onClose: () => void;
  onCreated: (s: StaffMember) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'manager' | 'staff'>('staff');
  const [submitting, setSubmitting] = useState(false);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [grantedIds, setGrantedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;
    ChannelService.getChannels('all')
      .then((list) => {
        if (mounted) setChannels(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const quotaFull = false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quotaFull) {
      toast.error('Đã đạt hạn mức nhân viên của gói cước');
      return;
    }
    if (!username.trim() || !password || !email.trim()) return;
    setSubmitting(true);
    try {
      const dto: CreateStaffDto = {
        username: username.trim(),
        password,
        email: email.trim(),
        displayName: displayName.trim() || undefined,
        phone: phone.trim() || undefined,
        role,
        channelIds: grantedIds.size > 0 ? Array.from(grantedIds) : [],
      };
      const created = await StaffService.create(dto);
      toast.success('Tạo nhân viên thành công');
      onCreated(created);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Tên đăng nhập (Username)" required>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            placeholder="vd: nv_sales01"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
        <Field label="Mật khẩu khởi tạo" required>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            placeholder="Tối thiểu 6 ký tự"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
      </div>

      <Field label="Họ và tên">
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="vd: Nguyễn Văn A"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="email@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
        <Field label="Số điện thoại">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09xx xxx xxx"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
      </div>

      <Field label="Vai trò hệ thống" required>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white cursor-pointer"
        >
          <option value="staff">👤 Nhân viên (staff) — Xử lý hội thoại & chăm sóc khách</option>
          {isOrgAdmin && <option value="manager">🛡️ Quản lý (manager) — Quản lý nhân viên & phân công</option>}
        </select>
      </Field>

      {/* Channel access picker */}
      <ChannelAccessPicker
        channels={channels}
        selected={grantedIds}
        onChange={setGrantedIds}
      />

      <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500">
        <Info className="w-4 h-4 text-primary-500 shrink-0" />
        <span>Tài khoản sẽ được kích hoạt ngay lập tức và có thể đăng nhập bằng username/mật khẩu vừa tạo.</span>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
        >
          Huỷ
        </button>
        <button
          type="submit"
          disabled={submitting || quotaFull}
          className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center gap-1.5 disabled:opacity-70"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          <span>Tạo nhân viên</span>
        </button>
      </div>
    </form>
  );
}

// ─── Tab 2: Mời qua email ────────────────────────────────────

function InviteTab({
  quota,
  isOrgAdmin,
  onClose,
}: {
  quota: StaffQuota | null;
  isOrgAdmin: boolean;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'manager' | 'staff'>('staff');
  const [submitting, setSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [emailFailed, setEmailFailed] = useState(false);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [grantedIds, setGrantedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;
    ChannelService.getChannels('all')
      .then((list) => {
        if (mounted) setChannels(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const quotaFull = false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quotaFull) {
      toast.error('Đã đạt hạn mức nhân viên của gói cước');
      return;
    }
    if (!email.trim()) return;
    setSubmitting(true);
    setEmailFailed(false);
    try {
      const res = await StaffService.invite({
        email: email.trim(),
        displayName: displayName.trim() || undefined,
        role,
        channelIds: grantedIds.size > 0 ? Array.from(grantedIds) : [],
      });
      setSentEmail(email.trim());
      if (!res.emailSent) {
        setEmailFailed(true);
      } else {
        toast.success(`Đã gửi lời mời tới ${email.trim()}`);
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (sentEmail) {
    return (
      <div className="p-6 space-y-4">
        <div
          className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${emailFailed
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
        >
          {emailFailed ? (
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-amber-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-600" />
          )}
          <div>
            <p className="font-bold text-sm mb-1">
              {emailFailed
                ? 'Lời mời đã tạo nhưng gửi email thất bại'
                : 'Đã gửi lời mời tham gia thành công!'}
            </p>
            <p className="leading-relaxed">
              {emailFailed
                ? `Tài khoản cho ${sentEmail} đã được tạo ở trạng thái chờ kích hoạt. Bạn có thể dùng chức năng "Gửi lại lời mời" sau.`
                : `${sentEmail} sẽ nhận được link kích hoạt có hiệu lực trong 72 giờ để tự đặt mật khẩu và bắt đầu làm việc.`}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setSentEmail(null);
              setEmailFailed(false);
              setEmail('');
              setDisplayName('');
            }}
            className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            Mời nhân viên khác
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 cursor-pointer shadow-md shadow-primary-500/25"
          >
            Đóng
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div className="p-3.5 rounded-xl bg-primary-50/70 border border-primary-100 text-primary-900 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-primary-600" />
        <span className="leading-relaxed">
          Nhân viên sẽ nhận được email chứa link kích hoạt có hiệu lực trong <strong>72 giờ</strong>.
          Họ click vào link để tự đặt mật khẩu và đăng nhập.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Địa chỉ Email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="email@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
        <Field label="Họ và tên">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="vd: Nguyễn Văn A"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
      </div>

      <Field label="Vai trò hệ thống" required>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white cursor-pointer"
        >
          <option value="staff">👤 Nhân viên (staff) — Xử lý hội thoại & chăm sóc khách</option>
          {isOrgAdmin && <option value="manager">🛡️ Quản lý (manager) — Quản lý nhân viên & phân công</option>}
        </select>
      </Field>

      {/* Channel access */}
      <ChannelAccessPicker
        channels={channels}
        selected={grantedIds}
        onChange={setGrantedIds}
        hint="Quyền kênh sẽ được áp dụng khi nhân viên kích hoạt tài khoản."
      />

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
        >
          Huỷ
        </button>
        <button
          type="submit"
          disabled={submitting || quotaFull}
          className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center gap-1.5 disabled:opacity-70"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Mail className="w-4 h-4" />
          )}
          <span>Gửi lời mời</span>
        </button>
      </div>
    </form>
  );
}

// ─── Edit modal ───────────────────────────────────────────────

function EditStaffModal({
  target,
  isOrgAdmin,
  isSelf,
  onClose,
  onUpdated,
}: {
  target: StaffMember;
  isOrgAdmin: boolean;
  isSelf: boolean;
  onClose: () => void;
  onUpdated: (s: StaffMember) => void;
}) {
  const [displayName, setDisplayName] = useState(target.displayName || '');
  const [phone, setPhone] = useState(target.phone || '');
  const [role, setRole] = useState<'manager' | 'staff'>(
    target.role === 'orgadmin' ? 'manager' : target.role,
  );
  const [maxConcurrent, setMaxConcurrent] = useState(
    target.maxConcurrentConversations != null ? String(target.maxConcurrentConversations) : '',
  );
  const [submitting, setSubmitting] = useState(false);

  if (isSelf) {
    return (
      <ModalShell onClose={onClose} title="Hồ sơ cá nhân" icon={<Edit3 className="w-5 h-5" />}>
        <div className="p-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-2 border border-amber-200/80">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">
            Cần xác thực mật khẩu để sửa hồ sơ bản thân
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Để đảm bảo an toàn, bạn không thể chỉnh sửa thông tin của chính mình tại trang Quản lý nhân viên. Vui lòng vào trang <strong>Thông tin cá nhân</strong> để xác thực mật khẩu hiện tại khi cập nhật.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer transition shadow-xs"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  const canChangeRole = isOrgAdmin && !isSelf && target.role !== 'orgadmin';
  const showCapacityField = (canChangeRole ? role : target.role) !== 'orgadmin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMax = maxConcurrent.trim();
    if (trimmedMax && (!/^\d+$/.test(trimmedMax) || Number(trimmedMax) < 1)) {
      toast.error('Giới hạn hội thoại phải là số nguyên dương');
      return;
    }
    setSubmitting(true);
    try {
      const dto: UpdateStaffDto = {
        displayName: displayName.trim() || (null as any),
        phone: phone.trim() || (null as any),
      };
      if (canChangeRole && role !== target.role) dto.role = role;
      if (showCapacityField) {
        dto.maxConcurrentConversations = trimmedMax ? Number(trimmedMax) : null;
      }
      const updated = await StaffService.update(target.id, dto);
      toast.success('Cập nhật thành công');
      onUpdated(updated);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} title={`Sửa nhân viên — @${target.username}`} icon={<Edit3 className="w-5 h-5" />}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <Field label="Họ và tên">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="vd: Nguyễn Văn A"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email đăng nhập (Cố định)">
            <input
              type="email"
              value={target.email}
              readOnly
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100/90 text-slate-500 text-xs font-medium outline-none cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Email đăng nhập cố định, không thể thay đổi sau khi tạo.
            </p>
          </Field>
          <Field label="Số điện thoại">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
            />
          </Field>
        </div>
        {canChangeRole && (
          <Field label="Vai trò hệ thống">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white cursor-pointer"
            >
              <option value="staff">👤 Nhân viên (staff)</option>
              <option value="manager">🛡️ Quản lý (manager)</option>
            </select>
          </Field>
        )}
        {showCapacityField && (
          <Field label="Giới hạn hội thoại tự động gán tối đa">
            <input
              type="number"
              min={1}
              max={1000}
              inputMode="numeric"
              value={maxConcurrent}
              onChange={(e) => setMaxConcurrent(e.target.value)}
              placeholder="Để trống = Không giới hạn"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Khi số hội thoại mở của nhân viên đạt ngưỡng này, hệ thống sẽ ngừng tự động phân công thêm việc mới.
            </p>
          </Field>
        )}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            Huỷ
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center gap-1.5 disabled:opacity-70"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ─── Reset password modal ─────────────────────────────────────

function ResetPasswordModal({
  target,
  onClose,
  onSubmit,
  generatedPwd,
}: {
  target: StaffMember;
  onClose: () => void;
  onSubmit: (mode: 'generate' | 'manual', pwd?: string) => Promise<void>;
  generatedPwd: string | null;
}) {
  const [mode, setMode] = useState<'generate' | 'manual'>('generate');
  const [pwd, setPwd] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async () => {
    if (mode === 'manual' && pwd.length < 6) {
      toast.error('Mật khẩu tối thiểu 6 ký tự');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(mode, mode === 'manual' ? pwd : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} title={`Đặt lại mật khẩu — @${target.username}`} icon={<KeyRound className="w-5 h-5" />}>
      <div className="p-6 space-y-4">
        {generatedPwd ? (
          <>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Mật khẩu mới đã được tạo thành công! Hãy sao chép và gửi cho nhân viên.</span>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3.5 py-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-sm font-bold break-all select-all tracking-wider">
                {generatedPwd}
              </code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(generatedPwd);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="px-4 py-3 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Đã copy' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
              <span>Mật khẩu chỉ hiển thị 1 lần duy nhất trên màn hình này vì lý do bảo mật.</span>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs text-slate-500">
              Chọn phương thức đặt lại mật khẩu cho <strong>@{target.username}</strong> ({target.email}):
            </p>
            <div className="space-y-2.5">
              <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${mode === 'generate' ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input
                  type="radio"
                  checked={mode === 'generate'}
                  onChange={() => setMode('generate')}
                  className="mt-0.5 w-4 h-4 text-primary-500 focus:ring-primary-400 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Tự động sinh mật khẩu ngẫu nhiên (12 ký tự)</span>
                  <span className="text-[11px] text-slate-500">Bảo mật cao, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</span>
                </div>
              </label>
              <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${mode === 'manual' ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input
                  type="radio"
                  checked={mode === 'manual'}
                  onChange={() => setMode('manual')}
                  className="mt-0.5 w-4 h-4 text-primary-500 focus:ring-primary-400 cursor-pointer"
                />
                <div className="flex-1">
                  <span className="text-xs font-bold text-slate-800 block">Tự đặt mật khẩu mới</span>
                  {mode === 'manual' && (
                    <input
                      type="text"
                      value={pwd}
                      onChange={(e) => setPwd(e.target.value)}
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      className="mt-2.5 w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-mono outline-none"
                    />
                  )}
                </div>
              </label>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={onClose}
                className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Huỷ
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center gap-1.5 disabled:opacity-70"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                <span>Đặt lại mật khẩu</span>
              </button>
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
}

// ─── Audit log modal ──────────────────────────────────────────

function AuditLogModal({ target, onClose }: { target: StaffMember; onClose: () => void }) {
  const [entries, setEntries] = useState<
    { id: string; action: string; actorId: string; createdAt: string; meta: Record<string, unknown> | null }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    StaffService.getAuditLog(target.id)
      .then((rows) => mounted && setEntries(rows))
      .catch((e) => mounted && toast.error((e as Error).message))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [target.id]);

  return (
    <ModalShell onClose={onClose} title={`Lịch sử thao tác — @${target.username}`} icon={<Info className="w-5 h-5" />} maxWidth="max-w-[640px]">
      <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
        {loading ? (
          <div className="text-xs text-slate-400 text-center py-10">
            <Loader2 className="w-5 h-5 inline animate-spin mr-2 text-primary-500" />
            <span>Đang tải nhật ký thao tác...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-10">
            <Info className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-400 font-medium">Chưa có lịch sử thao tác nào cho nhân viên này.</p>
          </div>
        ) : (
          entries.map((e) => (
            <div key={e.id} className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
              <div className="w-2.5 h-2.5 rounded-full bg-primary-500 mt-1.5 shrink-0 shadow-xs" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    {ACTION_LABELS[e.action] || e.action}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {new Date(e.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Thực hiện bởi: <span className="font-mono text-slate-700 font-semibold">{e.actorId.slice(0, 8)}…</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-6 pb-5 flex justify-end border-t border-slate-100 pt-3">
        <button
          onClick={onClose}
          className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
        >
          Đóng
        </button>
      </div>
    </ModalShell>
  );
}

// ─── Channel access modal ─────────────────────────────────────

function ChannelAccessModal({
  target,
  onClose,
}: {
  target: StaffMember;
  onClose: () => void;
}) {
  const [allChannels, setAllChannels] = useState<ChannelItem[]>([]);
  const [grantedIds, setGrantedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [channels, current] = await Promise.all([
          ChannelService.getChannels('all'),
          StaffService.getChannelAccess(target.id),
        ]);
        if (!mounted) return;
        setAllChannels(channels);
        setGrantedIds(new Set(current.map((c) => c.id)));
      } catch (err) {
        if (mounted) toast.error((err as Error).message);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [target.id]);

  const toggle = (id: string) => {
    setGrantedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await StaffService.setChannelAccess(target.id, Array.from(grantedIds));
      toast.success('Đã cập nhật quyền kênh');
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const grouped = useMemo(() => {
    const m = new Map<string, ChannelItem[]>();
    for (const c of allChannels) {
      const arr = m.get(c.platform) ?? [];
      arr.push(c);
      m.set(c.platform, arr);
    }
    return Array.from(m.entries());
  }, [allChannels]);

  return (
    <ModalShell
      onClose={onClose}
      title={`Phân quyền kênh — @${target.username}`}
      icon={<Network className="w-5 h-5" />}
      maxWidth="max-w-[640px]"
    >
      <div className="p-6 space-y-4">
        <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-900 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-violet-600" />
          <span className="leading-relaxed">
            Chọn các kênh mà <strong>@{target.username}</strong> được phép xem và nhắn tin.
            Nhân viên không có kênh nào sẽ không thấy bất kỳ hội thoại nào.
          </span>
        </div>

        {loading ? (
          <div className="text-xs text-slate-400 text-center py-12">
            <Loader2 className="w-5 h-5 inline animate-spin mr-2 text-primary-500" />
            <span>Đang tải danh sách kênh...</span>
          </div>
        ) : allChannels.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-10">
            Chưa có kênh chat nào trong doanh nghiệp. Hãy kết nối kênh ở mục Cài đặt kênh trước.
          </p>
        ) : (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {grouped.map(([platform, channels]) => {
              return (
                <div key={platform} className="border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <PlatformLogo platform={platform} size="xs" />
                      <span className="text-xs font-bold text-slate-800 uppercase">
                        {platform}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                      {channels.filter((c) => grantedIds.has(c.id)).length} / {channels.length} kênh
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {channels.map((c) => {
                      const checked = grantedIds.has(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition ${checked
                              ? 'border-primary-500 bg-white shadow-2xs ring-1 ring-primary-500'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(c.id)}
                            className="w-4 h-4 text-primary-500 rounded focus:ring-primary-400 cursor-pointer"
                          />
                          <PlatformLogo platform={c.platform} size="sm" />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 truncate">
                              {c.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {c.isConnected ? '🟢 Đang kết nối' : '⚪ Mất kết nối'}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500 font-medium">
            Đã cấp <strong className="text-slate-900 font-bold">{grantedIds.size}</strong> / {allChannels.length} kênh
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Huỷ
            </button>
            <button
              onClick={save}
              disabled={saving || loading}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white text-xs font-bold hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-md shadow-primary-500/25 flex items-center gap-1.5 disabled:opacity-70"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Lưu quyền kênh</span>
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Shared UI Helpers ─────────────────────────────────────────

function ModalShell({
  onClose,
  title,
  icon,
  children,
  maxWidth = 'max-w-[580px]',
}: {
  onClose: () => void;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className={`bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-[95vw] ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 text-primary-600">
            {icon}
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-slate-700 block">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

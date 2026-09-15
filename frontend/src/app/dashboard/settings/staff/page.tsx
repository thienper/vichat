'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import ConfirmModal from '@/components/common/ConfirmModal';
import toast from 'react-hot-toast';
import {
  StaffService,
  StaffMember,
  StaffQuota,
  ChannelSummary,
  CreateStaffDto,
  UpdateStaffDto,
} from '@/services/staff.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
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
  Briefcase,
  Inbox,
  Users as UsersIcon,
  Network,
  Mail,
} from 'lucide-react';

type RoleFilter = 'all' | 'orgadmin' | 'manager' | 'staff';
type StatusFilter = 'all' | 'active' | 'inactive';

interface CurrentUser {
  id?: string;
  role?: string;
}

const ROLE_LABELS: Record<string, { label: string; bg: string }> = {
  orgadmin: { label: 'Chủ DN', bg: 'bg-cyan-500 text-white' },
  org_admin: { label: 'Chủ DN', bg: 'bg-cyan-500 text-white' },
  admin: { label: 'Chủ DN', bg: 'bg-cyan-500 text-white' },
  manager: { label: 'Quản lý', bg: 'bg-violet-500 text-white' },
  staff: { label: 'Nhân viên', bg: 'bg-slate-500 text-white' },
  agent: { label: 'Nhân viên', bg: 'bg-slate-500 text-white' },
  user: { label: 'Nhân viên', bg: 'bg-slate-500 text-white' },
};

function getRoleBadge(role?: string): { label: string; bg: string } {
  if (!role) return { label: 'Nhân viên', bg: 'bg-slate-500 text-white' };
  const key = role.toLowerCase().replace(/[-_]/g, '');
  if (ROLE_LABELS[key]) return ROLE_LABELS[key];
  if (key.includes('admin')) return { label: 'Chủ DN', bg: 'bg-cyan-500 text-white' };
  if (key.includes('manage')) return { label: 'Quản lý', bg: 'bg-violet-500 text-white' };
  return { label: role, bg: 'bg-slate-500 text-white' };
}

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Tạo',
  UPDATE: 'Cập nhật',
  TOGGLE_ACTIVE: 'Khóa/Mở',
  RESET_PASSWORD: 'Đặt lại MK',
  SOFT_DELETE: 'Xóa mềm',
  RESTORE: 'Khôi phục',
  HARD_DELETE: 'Xóa cứng',
  ROLE_CHANGE: 'Đổi vai trò',
  CHANNEL_ACCESS_CHANGED: 'Đổi quyền kênh',
  INVITE: 'Mời qua email',
  RESEND_INVITE: 'Gửi lại lời mời',
  ACTIVATE: 'Kích hoạt',
};

const PLATFORM_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  zalo: { label: 'Zalo', color: 'bg-blue-50 text-blue-700 border-blue-200', emoji: '💬' },
  telegram: { label: 'Telegram', color: 'bg-sky-50 text-sky-700 border-sky-200', emoji: '✈️' },
  facebook: { label: 'Facebook', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', emoji: '📘' },
  fb_official: { label: 'Facebook', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', emoji: '📘' },
};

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
      toast.success('Đã xóa cứng nhân viên');
      setConfirmDelete(null);
      // refresh quota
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

  /**
   * BR-04 — Manager chỉ cấp channel cho Staff; OrgAdmin cấp được cho Manager/Staff.
   * OrgAdmin không cần (và không nên) cấp cho chính mình — full quyền.
   */
  const canAssignChannels = (member: StaffMember): boolean => {
    if (member.role === 'orgadmin') return false;
    if (member.id === me.id) return false;
    if (isOrgAdmin) return true;
    if (myRole === 'manager' && member.role === 'staff') return true;
    return false;
  };

  // ─── Render gates ─────────────────────────────────────────────

  if (!canManage) {
    return (
      <>
        <Topbar title="Quản lý Nhân viên" />
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <Shield className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-extrabold text-slate-700">
              Bạn không có quyền truy cập trang này
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Chỉ Chủ doanh nghiệp hoặc Quản lý mới có thể quản lý nhân viên.
            </p>
          </div>
        </div>
      </>
    );
  }

  const quotaBarColor =
    !quota || quota.max === 0
      ? 'bg-slate-300'
      : quota.percent >= 100
        ? 'bg-red-500'
        : quota.percent >= 80
          ? 'bg-amber-500'
          : 'bg-emerald-500';

  return (
    <>
      <Topbar title="Quản lý Nhân viên" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5 select-none bg-slate-50/50">
        {/* ── Quota banner ──────────────────────────────────────── */}
        {quota && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold shrink-0">
                  <UsersIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    Hạn mức nhân viên
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Đang dùng <strong className="text-slate-700">{quota.current}</strong> /{' '}
                    {quota.max} nhân viên (còn lại {quota.remaining})
                  </p>
                </div>
              </div>
              <div className="w-full sm:w-56">
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full ${quotaBarColor} transition-all duration-500`}
                    style={{ width: `${quota.percent}%` }}
                  />
                </div>
                <p className="text-[10px] font-bold text-slate-400 mt-1 text-right uppercase tracking-wider">
                  {quota.percent}%
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Search + Filters + Actions ──────────────────────── */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo username, email, tên, SĐT…"
                className="pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium w-full sm:w-72 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
            >
              <option value="all">Mọi vai trò</option>
              <option value="orgadmin">Chủ DN</option>
              <option value="manager">Quản lý</option>
              <option value="staff">Nhân viên</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Đã khóa / xóa mềm</option>
            </select>
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer shrink-0"
              title="Làm mới"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            disabled={false}
            className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed w-full lg:w-auto"
          >
            <UserPlus className="w-4 h-4" /> Thêm nhân viên
          </button>
        </div>

        {/* ── Table ─────────────────────────────────────────────── */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Nhân viên</th>
                  <th className="py-3.5 px-5">Email / SĐT</th>
                  <th className="py-3.5 px-5">Vai trò</th>
                  <th className="py-3.5 px-5">Đang xử lý</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right pr-6">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                      Đang tải danh sách nhân viên...
                    </td>
                  </tr>
                ) : staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-400">
                      <UsersIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-medium">Chưa có nhân viên nào.</p>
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
                      onAssignChannels={
                        canAssignChannels(s)
                          ? () => setChannelAccessTarget(s)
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

      {/* ─── Hard delete confirm ──────────────────────────────── */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        title="Xóa cứng nhân viên"
        description={
          confirmDelete
            ? `Hành động này KHÔNG thể hoàn tác. Tài khoản "${confirmDelete.username}" sẽ bị xóa vĩnh viễn cùng mọi phiên đăng nhập.`
            : ''
        }
        confirmText="Xóa cứng"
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
  onAssignChannels,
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
  onAssignChannels?: () => void;
}) {
  const role = getRoleBadge(member?.role);
  const isOrgAdmin = myRole === 'orgadmin';
  const canEdit = isMe || isOrgAdmin || (myRole === 'manager' && member.role === 'staff');
  const canToggle = !isMe && canEdit;
  const canSoft = isOrgAdmin && !isMe && member.role !== 'orgadmin';
  const canHard = isOrgAdmin && !isMe && member.role !== 'orgadmin' && !member.isActive;
  const canReset = !isMe && canEdit;
  const canChangeRole = isOrgAdmin && !isMe && member.role !== 'orgadmin';

  return (
    <tr className="hover:bg-slate-50/70 transition-colors">
      {/* Nhân viên */}
      <td className="py-3.5 px-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 text-white text-xs font-black flex items-center justify-center shrink-0">
            {(member.displayName || member.username || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-800 truncate flex items-center gap-2">
              {member.displayName || member.username}
              {isMe && (
                <span className="text-[9px] font-extrabold uppercase text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded">
                  Bạn
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">@{member.username}</div>
          </div>
        </div>
      </td>

      {/* Email / SĐT */}
      <td className="py-3.5 px-5">
        <div className="text-slate-700 font-medium truncate max-w-[220px]">{member.email}</div>
        {member.phone && (
          <div className="text-[11px] text-slate-400">{member.phone}</div>
        )}
      </td>

      {/* Vai trò */}
      <td className="py-3.5 px-5">
        <span className={`px-2.5 py-1 rounded-md ${role.bg} font-extrabold text-[10px] uppercase tracking-wide`}>
          {role.label}
        </span>
      </td>

      {/* Workload */}
      <td className="py-3.5 px-5">
        <div className="flex items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Inbox className="w-3 h-3" /> {member.workload?.assignedConversations ?? 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Briefcase className="w-3 h-3" /> {member.workload?.assignedCustomers ?? 0}
          </span>
        </div>
      </td>

      {/* Trạng thái */}
      <td className="py-3.5 px-5">
        {member.isActive ? (
          <span className="px-2.5 py-1 rounded-md bg-emerald-500 text-white text-[10px] font-extrabold uppercase">
            Hoạt động
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-md bg-amber-500 text-white text-[10px] font-extrabold uppercase">
            Đã khóa
          </span>
        )}
      </td>

      {/* Actions */}
      <td className="py-3.5 px-5 text-right pr-6">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {canEdit && (
            <button
              onClick={onEdit}
              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer"
              title="Sửa"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          {canReset && (
            <button
              onClick={onResetPwd}
              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer"
              title="Đặt lại mật khẩu"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
          )}
          {canToggle && (
            <button
              onClick={onToggleActive}
              className={`w-8 h-8 rounded-lg text-white flex items-center justify-center transition cursor-pointer ${
                member.isActive ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-500 hover:bg-emerald-600'
              }`}
              title={member.isActive ? 'Tạm khóa' : 'Kích hoạt'}
            >
              {member.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          )}
          {canSoft && member.isActive && (
            <button
              onClick={onSoftDelete}
              className="w-8 h-8 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center justify-center transition cursor-pointer"
              title="Xóa mềm"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canSoft && !member.isActive && (
            <button
              onClick={onRestore}
              className="w-8 h-8 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center transition cursor-pointer"
              title="Khôi phục"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canHard && (
            <button
              onClick={onHardDelete}
              className="w-8 h-8 rounded-lg bg-red-600 text-white hover:bg-red-700 flex items-center justify-center transition cursor-pointer"
              title="Xóa cứng (không thể khôi phục)"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onViewAudit}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer"
            title="Lịch sử thao tác"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
          {onAssignChannels && (
            <button
              onClick={onAssignChannels}
              className="w-8 h-8 rounded-lg border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 flex items-center justify-center transition cursor-pointer"
              title="Quyền kênh"
            >
              <Network className="w-3.5 h-3.5" />
            </button>
          )}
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
      <div className="px-6 pt-4 border-b border-slate-100">
        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab('direct')}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'direct'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Tạo trực tiếp
          </button>
          <button
            type="button"
            onClick={() => setTab('invite')}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'invite'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Mời qua email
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
  label = 'Quyền kênh (tuỳ chọn)',
  hint,
}: {
  channels: ChannelItem[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  label?: string;
  hint?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  // Không có channel nào → ẩn luôn (admin chưa tạo channel thì picker không cần hiện).
  if (channels.length === 0) return null;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Network className="w-3.5 h-3.5 text-violet-600" />
          {label}
        </span>
        <span className="text-[10px] text-slate-500 font-mono">
          {selected.size}/{channels.length} đã chọn
          {expanded ? ' ▲' : ' ▼'}
        </span>
      </button>
      {expanded && (
        <div className="p-3 max-h-48 overflow-y-auto space-y-1.5 bg-white">
          {hint && (
            <p className="text-[10px] text-slate-500 italic pb-1">{hint}</p>
          )}
          {channels.map((c) => {
            const checked = selected.has(c.id);
            const meta = PLATFORM_LABELS[c.platform] ?? {
              label: c.platform,
              color: 'bg-slate-50 text-slate-700 border-slate-200',
              emoji: '🔗',
            };
            return (
              <label
                key={c.id}
                className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
                  checked
                    ? 'border-primary-500 bg-primary-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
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
                  className="w-4 h-4 text-primary-500 rounded focus:ring-primary-400"
                />
                <span className="text-xs">{meta.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">{c.name}</div>
                </div>
                <span
                  className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${meta.color}`}
                >
                  {meta.label}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Tab 1: Tạo trực tiếp (giữ nguyên form cũ) ──────────────────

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

  // Load toàn bộ channels (admin view) để chọn quyền ngay khi tạo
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

  // TODO(local-dev): quotaFull đang luôn false vì backend quota check bị tắt.
  // Bật lại khi go-live: const quotaFull = quota != null && quota.percent >= 100;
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
        // Gửi kèm channelIds — backend grant atomic trong transaction.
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
        {quotaFull && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              Doanh nghiệp đã đạt giới hạn nhân viên tối đa của gói cước. Vui lòng nâng cấp gói cước.
            </span>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Username" required>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              placeholder="vd: nv01"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
            />
          </Field>
          <Field label="Mật khẩu" required>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
            />
          </Field>
        </div>
        <Field label="Họ tên">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="vd: Nguyễn Văn A"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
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
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
            />
          </Field>
          <Field label="Số điện thoại">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
            />
          </Field>
        </div>
        <Field label="Vai trò" required>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white"
          >
            <option value="staff">Nhân viên (staff)</option>
            {isOrgAdmin && <option value="manager">Quản lý (manager)</option>}
          </select>
        </Field>

        {/* Channel access (optional, collapsible) */}
        <ChannelAccessPicker
          channels={channels}
          selected={grantedIds}
          onChange={setGrantedIds}
        />

        <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Tài khoản sẽ được kích hoạt ngay và có thể đăng nhập.</span>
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
            className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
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

  // Load toàn bộ channels (admin view) — admin có thể chọn sẵn quyền kênh
  // để nhân viên có quyền ngay khi kích hoạt tài khoản qua email.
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

  // TODO(local-dev): quotaFull đang luôn false vì backend quota check bị tắt.
  // Bật lại khi go-live: const quotaFull = quota != null && quota.percent >= 100;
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
        // Gửi kèm channelIds — backend grant atomic cùng lúc tạo user.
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

  // Sau khi gửi thành công — hiển thị panel xác nhận
  if (sentEmail) {
    return (
      <div className="p-6 space-y-4">
        <div
          className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
            emailFailed
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {emailFailed ? (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <div>
            <p className="font-bold mb-1">
              {emailFailed
                ? 'Lời mời đã tạo nhưng gửi email thất bại'
                : 'Đã gửi lời mời tới email của nhân viên'}
            </p>
            <p>
              {emailFailed
                ? `Tài khoản cho ${sentEmail} đã được tạo ở trạng thái chờ kích hoạt. Bạn có thể dùng chức năng "Gửi lại lời mời" sau.`
                : `${sentEmail} sẽ nhận được link kích hoạt có hiệu lực trong 72 giờ. Họ click vào link để đặt mật khẩu và đăng nhập.`}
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
            Mời người khác
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20"
          >
            Đóng
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {quotaFull && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            Doanh nghiệp đã đạt giới hạn nhân viên tối đa của gói cước. Vui lòng nâng cấp gói cước.
          </span>
        </div>
      )}
      <div className="p-3 rounded-xl bg-primary-50 border border-primary-200 text-primary-800 text-xs flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          Nhân viên sẽ nhận được email chứa link kích hoạt có hiệu lực trong <strong>72 giờ</strong>.
          Họ click vào link để tự đặt mật khẩu và đăng nhập. Bạn có thể gửi lại lời mời nếu cần.
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="email@example.com"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
        <Field label="Họ tên">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="vd: Nguyễn Văn A"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
          />
        </Field>
      </div>
      <Field label="Vai trò" required>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white"
        >
          <option value="staff">Nhân viên (staff)</option>
          {isOrgAdmin && <option value="manager">Quản lý (manager)</option>}
        </select>
      </Field>

      {/* Channel access — cấp sẵn để nhân viên có quyền ngay khi kích hoạt */}
      <ChannelAccessPicker
        channels={channels}
        selected={grantedIds}
        onChange={setGrantedIds}
        hint="Quyền sẽ được áp dụng khi nhân viên kích hoạt tài khoản. Bỏ qua nếu muốn cấp sau."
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
          className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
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
  const [email, setEmail] = useState(target.email);
  const [phone, setPhone] = useState(target.phone || '');
  const [role, setRole] = useState<'manager' | 'staff'>(
    target.role === 'orgadmin' ? 'manager' : target.role,
  );
  // P1 (Giao việc): giới hạn số hội thoại được TỰ ĐỘNG gán cùng lúc. Rỗng = không giới hạn.
  const [maxConcurrent, setMaxConcurrent] = useState(
    target.maxConcurrentConversations != null ? String(target.maxConcurrentConversations) : '',
  );
  const [submitting, setSubmitting] = useState(false);

  const canChangeRole = isOrgAdmin && !isSelf && target.role !== 'orgadmin';
  // OrgAdmin không nằm trong vòng xoay auto-assign nên không cần cấu hình giới hạn.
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
        displayName: displayName.trim() || null as any,
        email: email.trim(),
        phone: phone.trim() || null as any,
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
    <ModalShell onClose={onClose} title={`Sửa — @${target.username}`} icon={<Edit3 className="w-5 h-5" />}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <Field label="Họ tên">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
          />
        </Field>
        <Field label="Email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
          />
        </Field>
        <Field label="Số điện thoại">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
          />
        </Field>
        {canChangeRole && (
          <Field label="Vai trò">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none bg-white"
            >
              <option value="staff">Nhân viên (staff)</option>
              <option value="manager">Quản lý (manager)</option>
            </select>
          </Field>
        )}
        {showCapacityField && (
          <Field label="Giới hạn hội thoại tự động giao">
            <input
              type="number"
              min={1}
              max={1000}
              inputMode="numeric"
              value={maxConcurrent}
              onChange={(e) => setMaxConcurrent(e.target.value)}
              placeholder="Để trống = không giới hạn"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Khi tổng số hội thoại đang mở của nhân viên này (gán tay, tự nhận, hoặc tự động) đạt mức này, hệ thống sẽ ngừng TỰ ĐỘNG giao thêm việc mới cho họ. Quản lý vẫn có thể gán tay vượt mức này nếu cần.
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
            className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Cập nhật</span>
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
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Mật khẩu mới đã được đặt. Hãy sao chép và gửi cho nhân viên qua kênh bảo mật.</span>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-sm font-bold break-all">
                {generatedPwd}
              </code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(generatedPwd);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="px-3 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Đã copy' : 'Copy'}
              </button>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Mật khẩu chỉ hiển thị 1 lần. Đóng modal sẽ không xem lại được.</span>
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
              Chọn cách đặt lại mật khẩu cho <strong>@{target.username}</strong>. Mật khẩu sẽ được trả về 1 lần duy nhất.
            </p>
            <div className="space-y-2">
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${mode === 'generate' ? 'border-primary-500 bg-primary-50/30' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input
                  type="radio"
                  checked={mode === 'generate'}
                  onChange={() => setMode('generate')}
                  className="mt-1 w-4 h-4 text-primary-500 focus:ring-primary-400"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Tự sinh mật khẩu ngẫu nhiên (12 ký tự)</span>
                  <span className="text-[11px] text-slate-500">Bảo mật cao, không trùng lặp.</span>
                </div>
              </label>
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${mode === 'manual' ? 'border-primary-500 bg-primary-50/30' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input
                  type="radio"
                  checked={mode === 'manual'}
                  onChange={() => setMode('manual')}
                  className="mt-1 w-4 h-4 text-primary-500 focus:ring-primary-400"
                />
                <div className="flex-1">
                  <span className="text-xs font-bold text-slate-800 block">Tự nhập mật khẩu</span>
                  {mode === 'manual' && (
                    <input
                      type="text"
                      value={pwd}
                      onChange={(e) => setPwd(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="mt-2 w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-mono outline-none"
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
                className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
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
    <ModalShell onClose={onClose} title={`Lịch sử — @${target.username}`} icon={<Info className="w-5 h-5" />} maxWidth="max-w-[640px]">
      <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
        {loading ? (
          <p className="text-xs text-slate-400 text-center py-8">
            <Loader2 className="w-4 h-4 inline animate-spin mr-2" />
            Đang tải...
          </p>
        ) : entries.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">Chưa có lịch sử thao tác.</p>
        ) : (
          entries.map((e) => (
            <div key={e.id} className="flex items-start gap-3 p-3 rounded-xl border border-slate-100">
              <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">
                    {ACTION_LABELS[e.action] || e.action}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {new Date(e.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  bởi <span className="font-mono">{e.actorId.slice(0, 8)}…</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-6 pb-5 flex justify-end">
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

// ─── Shared shell ─────────────────────────────────────────────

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
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className={`bg-white rounded-3xl shadow-2xl border border-slate-200 w-[95vw] ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150`}>
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 text-primary-600">{icon}<h3 className="text-base font-bold text-slate-800">{title}</h3></div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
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
    <div className="space-y-1">
      <label className="text-xs font-bold text-slate-700 block">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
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

  // Load all channels (admin view) + current access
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

  // Group by platform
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
      title={`Quyền kênh — @${target.username}`}
      icon={<Network className="w-5 h-5" />}
      maxWidth="max-w-[640px]"
    >
      <div className="p-6 space-y-4">
        <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 text-violet-800 text-xs flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            Tick những kênh <strong>@{target.username}</strong> được phép truy cập.
            Bỏ tick = thu hồi quyền. Nhân viên <strong>không có kênh nào</strong> sẽ
            không thấy hội thoại / khách hàng nào (deny by default).
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 text-center py-10">
            <Loader2 className="w-4 h-4 inline animate-spin mr-2" />
            Đang tải...
          </p>
        ) : allChannels.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-10">
            Chưa có kênh chat nào trong tenant. Hãy kết nối kênh trước.
          </p>
        ) : (
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {grouped.map(([platform, channels]) => {
              const meta = PLATFORM_LABELS[platform] ?? {
                label: platform,
                color: 'bg-slate-50 text-slate-700 border-slate-200',
                emoji: '🔗',
              };
              return (
                <div key={platform}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-extrabold text-slate-700">
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {channels.filter((c) => grantedIds.has(c.id)).length} / {channels.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {channels.map((c) => {
                      const checked = grantedIds.has(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition ${
                            checked
                              ? 'border-primary-500 bg-primary-50/40'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(c.id)}
                            className="w-4 h-4 text-primary-500 rounded focus:ring-primary-400"
                          />
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-base shrink-0 overflow-hidden">
                            {c.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={c.avatarUrl}
                                alt={c.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{meta.emoji}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 truncate">
                              {c.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {c.isConnected ? 'Đang kết nối' : 'Mất kết nối'}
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
            Đã chọn <strong className="text-slate-700">{grantedIds.size}</strong> / {allChannels.length} kênh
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
              className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Lưu quyền</span>
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

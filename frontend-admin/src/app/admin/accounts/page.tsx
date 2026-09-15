'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  KeyRound,
  Lock,
  Unlock,
  Building2,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import toast from 'react-hot-toast';

interface UserAccount {
  id: string;
  email: string;
  displayName?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  role: { id: number; name: string };
  tenant?: { id: string; name: string; slug: string };
}

interface TenantOption {
  id: string;
  name: string;
}

export default function AdminAccountsPage() {
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('all');

  const {
    items: users,
    loading,
    page,
    totalPages,
    total,
    setPage,
    search: searchQuery,
    setSearch: setSearchQuery,
    refresh,
  } = usePaginatedList<UserAccount>('/admin/accounts', {
    pageSize: 20,
    params: { role: selectedRole !== 'all' ? selectedRole : undefined },
    errorMessage: 'Không thể tải danh sách tài khoản',
  });

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserAccount | null>(null);
  const [resetPassUser, setResetPassUser] = useState<UserAccount | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('Vichat@2026');

  // Form State
  const [createForm, setCreateForm] = useState({
    email: '',
    password: 'Vichat@2026',
    displayName: '',
    phone: '',
    tenantId: '',
    roleName: 'staff',
    isActive: true,
  });

  const [editForm, setEditForm] = useState({
    displayName: '',
    phone: '',
    roleName: 'staff',
    tenantId: '',
    isActive: true,
  });

  // Danh sách doanh nghiệp chỉ dùng cho dropdown → tải một lần khi mount.
  // Dropdown chỉ hiển thị tối đa 200 — khi vượt số này cần đổi sang combobox
  // async có search (TODO). Hiện chưa làm vì superadmin chưa có luồng > 200.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await AdminApiService.get<{ items: TenantOption[] }>('/admin/tenants', {
          limit: 200,
        });
        if (!cancelled) setTenants(res.items || []);
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Không thể tải danh sách doanh nghiệp');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRoleChange = (role: string) => {
    setSelectedRole(role);
  };

  const handleOpenCreate = () => {
    setCreateForm({
      email: '',
      password: 'Vichat@2026',
      displayName: '',
      phone: '',
      tenantId: tenants[0]?.id || '',
      roleName: 'staff',
      isActive: true,
    });
    setIsCreateModalOpen(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.email || !createForm.displayName || !createForm.tenantId) {
      toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc');
      return;
    }

    try {
      await AdminApiService.request('/admin/accounts', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      toast.success('Khởi tạo người dùng mới thành công');
      setIsCreateModalOpen(false);
      refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tạo người dùng');
    }
  };

  const handleOpenEdit = (u: UserAccount) => {
    setEditUser(u);
    setEditForm({
      displayName: u.displayName || '',
      phone: u.phone || '',
      roleName: u.role?.name || 'staff',
      tenantId: u.tenant?.id || tenants[0]?.id || '',
      isActive: u.isActive,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    try {
      await AdminApiService.request(`/admin/accounts/${editUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      toast.success('Cập nhật người dùng thành công');
      setEditUser(null);
      refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi cập nhật người dùng');
    }
  };

  const handleToggleActive = async (u: UserAccount) => {
    try {
      await AdminApiService.request(`/admin/accounts/${u.id}/toggle-active`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      toast.success(`Đã ${!u.isActive ? 'mở khóa' : 'tạm khóa'} tài khoản ${u.email}`);
      refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassUser || !newPasswordInput.trim()) return;

    try {
      await AdminApiService.request(`/admin/accounts/${resetPassUser.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: newPasswordInput.trim() }),
      });
      toast.success(`Đã đặt lại mật khẩu cho ${resetPassUser.email}`);
      setResetPassUser(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đổi mật khẩu');
    }
  };

  const getRoleBadge = (roleName: string) => {
    switch (roleName) {
      case 'superadmin':
        return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-200';
      case 'orgadmin':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200';
      case 'manager':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200';
      case 'staff':
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Quản Lý Tài Khoản Toàn Sàn (Accounts)
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                {total} Tài khoản
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Thêm mới người dùng, phân quyền vai trò (SuperAdmin, OrgAdmin, Manager, Staff), đổi doanh nghiệp trực thuộc và hỗ trợ đặt lại mật khẩu.
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Thêm Tài Khoản Mới
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm tài khoản theo email, tên, số điện thoại..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {['all', 'superadmin', 'orgadmin', 'manager', 'staff'].map((r) => (
            <button
              key={r}
              onClick={() => handleRoleChange(r)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedRole === r
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {r === 'all' ? 'Tất cả vai trò' : r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Người Dùng / Email</th>
                <th className="p-4">Doanh Nghiệp (Tenant)</th>
                <th className="p-4">Vai Trò</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4">Ngày Tạo</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">Đang tải danh sách tài khoản...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">Không tìm thấy tài khoản phù hợp.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    className={`transition-colors ${
                      !u.isActive
                        ? 'bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50/60 dark:hover:bg-red-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center font-bold text-sm">
                          {(u.displayName || u.email).charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong className="block text-slate-900 dark:text-white text-sm">{u.displayName || '—'}</strong>
                          <span className="text-slate-400 text-[11px]">{u.email} {u.phone ? `• ${u.phone}` : ''}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {u.tenant?.name || '—'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[10px] border ${getRoleBadge(u.role?.name)}`}>
                        {u.role?.name}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full font-semibold ${
                        u.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300'
                      }`}>
                        {u.isActive ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="p-4 text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setResetPassUser(u);
                            setNewPasswordInput('Vichat@2026');
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Đặt lại mật khẩu"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Chỉnh sửa thông tin"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          className={`p-1.5 rounded-lg border transition-all ${
                            !u.isActive
                              ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100 hover:border-red-300 dark:bg-red-950/50 dark:border-red-800 dark:text-red-400 shadow-xs'
                              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:hover:bg-slate-800'
                          }`}
                          title={u.isActive ? 'Khóa tài khoản này' : 'Tài khoản đang bị khóa - Bấm để mở khóa'}
                        >
                          {!u.isActive ? (
                            <Lock className="w-4 h-4 text-red-600 dark:text-red-400" />
                          ) : (
                            <Unlock className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          onChange={setPage}
          label="tài khoản"
        />
      </div>

      {/* Modal Thêm Người Dùng */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Thêm Tài Khoản Người Dùng Mới</h3>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Đăng Nhập *
                </label>
                <input
                  type="email"
                  placeholder="user@doanhnghiep.vn"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Họ Và Tên *
                  </label>
                  <input
                    type="text"
                    placeholder="Nguyễn Văn A"
                    value={createForm.displayName}
                    onChange={(e) => setCreateForm({ ...createForm, displayName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Số Điện Thoại
                  </label>
                  <input
                    type="text"
                    placeholder="0912345678"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Doanh Nghiệp (Tenant) *
                  </label>
                  <select
                    value={createForm.tenantId}
                    onChange={(e) => setCreateForm({ ...createForm, tenantId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    required
                  >
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Vai Trò (Role) *
                  </label>
                  <select
                    value={createForm.roleName}
                    onChange={(e) => setCreateForm({ ...createForm, roleName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="staff">Nhân viên (Staff)</option>
                    <option value="manager">Quản lý (Manager)</option>
                    <option value="orgadmin">Chủ shop (OrgAdmin)</option>
                    <option value="superadmin">SuperAdmin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mật Khẩu Khởi Tạo
                </label>
                <input
                  type="text"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-purple-600 text-white font-semibold text-xs shadow-md"
                >
                  Tạo Tài Khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Sửa Người Dùng */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Chỉnh Sửa Tài Khoản ({editUser.email})</h3>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Họ Và Tên
                </label>
                <input
                  type="text"
                  value={editForm.displayName}
                  onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Số Điện Thoại
                </label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Doanh Nghiệp Trực Thuộc
                </label>
                <select
                  value={editForm.tenantId}
                  onChange={(e) => setEditForm({ ...editForm, tenantId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Vai Trò (Role)
                </label>
                <select
                  value={editForm.roleName}
                  onChange={(e) => setEditForm({ ...editForm, roleName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="staff">Nhân viên (Staff)</option>
                  <option value="manager">Quản lý (Manager)</option>
                  <option value="orgadmin">Chủ shop (OrgAdmin)</option>
                  <option value="superadmin">SuperAdmin</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveUser"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="isActiveUser" className="text-sm font-medium cursor-pointer">
                  Tài khoản đang kích hoạt hoạt động
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-purple-600 text-white font-semibold text-xs shadow-md"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Đặt Lại Mật Khẩu */}
      {resetPassUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Đặt Lại Mật Khẩu Người Dùng</h3>
            <p className="text-xs text-slate-500">
              Nhập mật khẩu mới cho tài khoản <strong>{resetPassUser.email}</strong>.
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="text"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Nhập mật khẩu mới..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:ring-2 focus:ring-purple-500"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPassUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  Đổi Mật Khẩu Ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

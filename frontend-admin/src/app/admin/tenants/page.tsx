'use client';

import { useState } from 'react';
import {
  Building2,
  Search,
  Plus,
  Edit2,
  CalendarPlus,
  Users,
  MessageSquare,
  Shield,
  Layers,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  XCircle,
  X,
  Radio,
  Clock,
  UserCheck,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import PlatformLogo from '@/components/common/PlatformLogo';
import toast from 'react-hot-toast';



interface TenantUser {
  id: string;
  email: string;
  displayName?: string;
  phone?: string;
  role?: { name: string };
  isActive: boolean;
  createdAt: string;
}

interface TenantChannel {
  id: string;
  name: string;
  platform: string;
  isConnected: boolean;
  avatarUrl?: string;
  createdAt: string;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  packageId?: number;
  package?: { id: number; name: string; priceMonthly: number; slug?: string };
  paidUntil?: string | null;
  trialEndsAt?: string | null;
  hasUsedTrial?: boolean;
  isActive: boolean;
  createdAt: string;
  forcedPackageId?: number | null;
  forcedPackage?: { id: number; name: string; priceMonthly: number; slug?: string } | null;
  forcedType?: string | null;
  forcedUntil?: string | null;
  forcedAt?: string | null;
  forcedReason?: string | null;
  _count?: {
    users: number;
    channels?: number;
    conversations?: number;
  };
  users?: TenantUser[];
  channels?: TenantChannel[];
  channelsCount?: number;
  conversationsCount?: number;
}

export default function AdminTenantsPage() {
  const [selectedPackage, setSelectedPackage] = useState<string>('all');

  const {
    items: tenants,
    loading,
    page,
    totalPages,
    total,
    setPage,
    search: searchQuery,
    setSearch: setSearchQuery,
    refresh: loadTenants,
  } = usePaginatedList<Tenant>('/admin/tenants', {
    pageSize: 20,
    params: { packageId: selectedPackage !== 'all' ? selectedPackage : undefined },
    errorMessage: 'Không thể tải danh sách doanh nghiệp',
  });

  // Modals
  const [selectedTenantDetail, setSelectedTenantDetail] = useState<Tenant | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'members' | 'channels'>('overview');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [extendTenant, setExtendTenant] = useState<Tenant | null>(null);
  const [extendMonths, setExtendMonths] = useState(1);

  // Create Form State
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    packageId: 1,
    trialDays: 14,
    ownerName: '',
    ownerEmail: '',
    ownerPassword: 'Vichat@2026',
    ownerPhone: '',
  });

  // Edit Form State
  const [editForm, setEditForm] = useState({
    name: '',
    isActive: true,
    forcedType: 'none',
    forcedDays: 14,
    customUntilDate: '',
  });

  const handleOpenDetail = async (id: string) => {
    try {
      const detail = await AdminApiService.request<Tenant>(`/admin/tenants/${id}`);
      setSelectedTenantDetail(detail);
      setDetailTab('overview');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết doanh nghiệp');
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.ownerEmail) {
      toast.error('Vui lòng điền tên doanh nghiệp và email quản trị viên');
      return;
    }

    try {
      const slug = createForm.slug || createForm.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
      await AdminApiService.request('/admin/tenants', {
        method: 'POST',
        body: JSON.stringify({ ...createForm, slug }),
      });
      toast.success('Khởi tạo doanh nghiệp mới thành công');
      setIsCreateModalOpen(false);
      loadTenants();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi tạo doanh nghiệp');
    }
  };

  const handleOpenEdit = (t: Tenant) => {
    setEditTenant(t);
    const isForcedActive = Boolean(
      t.forcedUntil &&
      new Date(t.forcedUntil).getTime() > Date.now() &&
      (t.forcedType || t.forcedPackage),
    );

    let initialForcedType = 'none';
    let initialForcedDays = 14;
    let initialCustomDate = '';

    if (isForcedActive) {
      initialForcedType = t.forcedType || (t.forcedPackage?.slug ?? 'pro');
      initialForcedDays = -1;
      initialCustomDate = new Date(t.forcedUntil!).toISOString().split('T')[0];
    }

    setEditForm({
      name: t.name,
      isActive: t.isActive,
      forcedType: initialForcedType,
      forcedDays: initialForcedDays,
      customUntilDate: initialCustomDate,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTenant) return;

    try {
      const payload: Record<string, unknown> = {
        name: editForm.name,
        isActive: editForm.isActive,
      };

      if (editForm.forcedType === 'none') {
        payload.forcedType = 'none';
      } else {
        payload.forcedType = editForm.forcedType;
        if (editForm.forcedDays === -1) {
          if (!editForm.customUntilDate) {
            toast.error('Vui lòng chọn ngày hết hạn ép gói');
            return;
          }
          const endOfDay = new Date(`${editForm.customUntilDate}T23:59:59`);
          payload.forcedUntil = endOfDay.toISOString();
        } else {
          payload.forcedDays = editForm.forcedDays;
        }
      }

      await AdminApiService.request(`/admin/tenants/${editTenant.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Cập nhật doanh nghiệp thành công');
      setEditTenant(null);
      loadTenants();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi cập nhật doanh nghiệp');
    }
  };

  const handleExtend = async () => {
    if (!extendTenant) return;
    try {
      await AdminApiService.request(`/admin/tenants/${extendTenant.id}/extend`, {
        method: 'POST',
        body: JSON.stringify({ months: extendMonths }),
      });
      toast.success(`Đã gia hạn +${extendMonths} tháng cho ${extendTenant.name}`);
      setExtendTenant(null);
      loadTenants();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Gia hạn thất bại');
    }
  };

  const getPackageBadge = (name?: string) => {
    const n = name?.toLowerCase();
    if (n === 'enterprise') return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200';
    if (n === 'pro') return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200';
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Quản Lý Doanh Nghiệp (Tenants)
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                {total} Doanh nghiệp
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Quản lý danh sách đối tác doanh nghiệp, gói cước, số lượng thành viên, kênh kết nối và gia hạn dịch vụ thủ công.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setCreateForm({
              name: '',
              slug: '',
              packageId: 1,
              trialDays: 14,
              ownerName: '',
              ownerEmail: '',
              ownerPassword: 'Vichat@2026',
              ownerPhone: '',
            });
            setIsCreateModalOpen(true);
          }}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo Doanh Nghiệp Mới
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm doanh nghiệp theo tên, slug..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {['all', '1', '2', '3'].map((pkg) => (
            <button
              key={pkg}
              onClick={() => setSelectedPackage(pkg)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedPackage === pkg
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {pkg === 'all' ? 'Tất cả gói' : pkg === '1' ? 'Gói Free' : pkg === '2' ? 'Gói Pro' : 'Gói Enterprise'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Doanh Nghiệp / Slug</th>
                <th className="p-4">Gói Dịch Vụ</th>
                <th className="p-4">Thành Viên</th>
                <th className="p-4">Hạn Sử Dụng</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">Đang tải danh sách doanh nghiệp...</td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">Không tìm thấy doanh nghiệp phù hợp.</td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center font-bold text-sm">
                          {t.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong className="block text-slate-900 dark:text-white text-sm">{t.name}</strong>
                          <span className="text-slate-400 font-mono text-[11px]">/{t.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {(() => {
                        const isForced = Boolean(
                          t.forcedUntil &&
                          new Date(t.forcedUntil).getTime() > Date.now() &&
                          (t.forcedType || t.forcedPackage)
                        );
                        if (isForced) {
                          const displayPkgName =
                            t.forcedType === 'trial'
                              ? 'DÙNG THỬ PRO'
                              : (t.forcedPackage?.name || t.forcedType || 'PRO').toUpperCase();
                          return (
                            <div className="space-y-1">
                              <span
                                className={`px-2.5 py-1 rounded-lg font-bold border inline-block ${
                                  t.forcedType === 'trial'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200'
                                    : getPackageBadge(t.forcedPackage?.slug || t.forcedType || 'pro')
                                }`}
                              >
                                {displayPkgName}
                              </span>
                              <span className="block text-[9px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-wide">
                                ⚡ Đang ép quyền
                              </span>
                            </div>
                          );
                        }
                        return (
                          <span className={`px-2.5 py-1 rounded-lg font-bold border ${getPackageBadge(t.package?.slug || t.package?.name)}`}>
                            {t.package?.name?.toUpperCase() || 'FREE'}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {t._count?.users || 0} tài khoản
                      </span>
                    </td>
                    <td className="p-4">
                      {(() => {
                        const isForced = Boolean(
                          t.forcedUntil &&
                          new Date(t.forcedUntil).getTime() > Date.now() &&
                          (t.forcedType || t.forcedPackage)
                        );
                        if (isForced) {
                          return (
                            <div>
                              <span className="font-bold text-purple-600 dark:text-purple-400">
                                Ép đến: {new Date(t.forcedUntil!).toLocaleDateString('vi-VN')}
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                Gói gốc: {t.package?.name || 'Free'}{' '}
                                {t.paidUntil ? `(hạn ${new Date(t.paidUntil).toLocaleDateString('vi-VN')})` : ''}
                              </span>
                            </div>
                          );
                        }
                        if (t.paidUntil) {
                          return (
                            <div>
                              <span className="font-semibold text-emerald-600">
                                {new Date(t.paidUntil).toLocaleDateString('vi-VN')}
                              </span>
                              <span className="text-[10px] text-slate-400 block">Đã mua gói</span>
                            </div>
                          );
                        }
                        if (t.trialEndsAt) {
                          return (
                            <div>
                              <span className="text-amber-600 font-semibold">
                                {new Date(t.trialEndsAt).toLocaleDateString('vi-VN')}
                              </span>
                              <span className="text-[10px] text-slate-400 block">Dùng thử (Trial)</span>
                            </div>
                          );
                        }
                        return <span className="text-slate-400">Vĩnh viễn</span>;
                      })()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full font-semibold ${
                        t.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300'
                      }`}>
                        {t.isActive ? 'Hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(t.id)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-xs font-semibold"
                        >
                          Chi Tiết
                        </button>
                        <button
                          onClick={() => setExtendTenant(t)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Gia hạn gói thủ công"
                        >
                          <CalendarPlus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(t)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Chỉnh sửa thông tin"
                        >
                          <Edit2 className="w-4 h-4" />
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
          label="doanh nghiệp"
        />
      </div>

      {/* Drawer / Modal Chi Tiết Doanh Nghiệp */}
      {selectedTenantDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600/10 text-purple-600 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">{selectedTenantDetail.name}</h3>
                  <span className="text-xs text-slate-400">Mã định danh: {selectedTenantDetail.id}</span>
                </div>
              </div>
              <button onClick={() => setSelectedTenantDetail(null)} className="p-2 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs in Drawer */}
            <div className="flex items-center gap-4 px-6 pt-4 border-b border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setDetailTab('overview')}
                className={`pb-3 text-xs font-bold transition border-b-2 ${
                  detailTab === 'overview'
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Tổng Quan & Gói Cước
              </button>
              <button
                onClick={() => setDetailTab('members')}
                className={`pb-3 text-xs font-bold transition border-b-2 ${
                  detailTab === 'members'
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Thành Viên ({selectedTenantDetail.users?.length || 0})
              </button>
              <button
                onClick={() => setDetailTab('channels')}
                className={`pb-3 text-xs font-bold transition border-b-2 ${
                  detailTab === 'channels'
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Kênh Mạng Xã Hội ({selectedTenantDetail.channels?.length || 0})
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {detailTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-xs text-slate-400">Gói Cước Hiện Tại</span>
                      <strong className="block text-base text-purple-600 mt-1 font-bold">
                        {selectedTenantDetail.package?.name?.toUpperCase() || 'FREE'}
                      </strong>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-xs text-slate-400">Tổng Tin Nhắn</span>
                      <strong className="block text-base text-slate-800 dark:text-slate-200 mt-1 font-bold">
                        {selectedTenantDetail.conversationsCount || 0}
                      </strong>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-xs text-slate-400">Kênh Đã Kết Nối</span>
                      <strong className="block text-base text-emerald-600 mt-1 font-bold">
                        {selectedTenantDetail.channelsCount || 0}
                      </strong>
                    </div>
                  </div>

                  <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-100 dark:border-purple-900/40 text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                    <p>Ngày tạo doanh nghiệp: <strong>{new Date(selectedTenantDetail.createdAt).toLocaleDateString('vi-VN')}</strong></p>
                    <p>Hạn thanh toán (Paid Until): <strong>{selectedTenantDetail.paidUntil ? new Date(selectedTenantDetail.paidUntil).toLocaleDateString('vi-VN') : 'Chưa có'}</strong></p>
                    <p>Hạn dùng thử (Trial): <strong>{selectedTenantDetail.trialEndsAt ? new Date(selectedTenantDetail.trialEndsAt).toLocaleDateString('vi-VN') : 'Không'}</strong></p>
                  </div>
                </div>
              )}

              {detailTab === 'members' && (
                <div className="space-y-2">
                  {selectedTenantDetail.users?.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs">
                      <div>
                        <strong className="block text-slate-900 dark:text-white font-semibold">{u.displayName || u.email}</strong>
                        <span className="text-slate-400">{u.email} {u.phone ? `• ${u.phone}` : ''}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold uppercase text-[10px]">
                          {u.role?.name || 'staff'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === 'channels' && (
                <div className="space-y-2">
                  {selectedTenantDetail.channels && selectedTenantDetail.channels.length > 0 ? (
                    selectedTenantDetail.channels.map((ch) => (
                      <div key={ch.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs">
                        <div className="flex items-center gap-3">
                          <PlatformLogo platform={ch.platform} size="md" showBadge={ch.isConnected} />
                          <div>
                            <strong className="block text-slate-900 dark:text-white font-semibold">{ch.name}</strong>
                            <span className="text-slate-400 capitalize">{ch.platform}</span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          ch.isConnected ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {ch.isConnected ? 'Đang kết nối' : 'Ngắt kết nối'}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">Doanh nghiệp chưa kết nối kênh mạng xã hội nào.</div>
                  )}
                </div>
              )}

            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedTenantDetail(null)}
                className="px-5 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-xs rounded-xl"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tạo Doanh Nghiệp Mới */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Khởi Tạo Doanh Nghiệp Mới</h3>
            <form onSubmit={handleCreateTenant} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tên Doanh Nghiệp / Shop *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Mỹ Phẩm An An"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Gói Cước Ban Đầu
                  </label>
                  <select
                    value={createForm.packageId}
                    onChange={(e) => setCreateForm({ ...createForm, packageId: parseInt(e.target.value, 10) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value={1}>Gói Free</option>
                    <option value={2}>Gói Pro</option>
                    <option value={3}>Gói Enterprise</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Số Ngày Dùng Thử
                  </label>
                  <input
                    type="number"
                    value={createForm.trialDays}
                    onChange={(e) => setCreateForm({ ...createForm, trialDays: parseInt(e.target.value, 10) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <span className="text-xs font-bold text-purple-600 block uppercase">Tài Khoản Quản Trị Viên (OrgAdmin)</span>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Email Chủ Doanh Nghiệp *
                  </label>
                  <input
                    type="email"
                    placeholder="owner@anan.vn"
                    value={createForm.ownerEmail}
                    onChange={(e) => setCreateForm({ ...createForm, ownerEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Họ Tên Quản Trị Viên
                    </label>
                    <input
                      type="text"
                      placeholder="Nguyễn Văn A"
                      value={createForm.ownerName}
                      onChange={(e) => setCreateForm({ ...createForm, ownerName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Mật Khẩu Khởi Tạo
                    </label>
                    <input
                      type="text"
                      value={createForm.ownerPassword}
                      onChange={(e) => setCreateForm({ ...createForm, ownerPassword: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                    />
                  </div>
                </div>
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
                  Khởi Tạo Doanh Nghiệp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Gia Hạn Thủ Công */}
      {extendTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-sm rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Gia Hạn Dịch Vụ Thủ Công</h3>
            <p className="text-xs text-slate-500">
              Gia hạn thời gian sử dụng dịch vụ cho doanh nghiệp <strong>{extendTenant.name}</strong>.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 3, 6].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExtendMonths(m)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    extendMonths === m
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  +{m} Tháng
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button
                onClick={() => setExtendTenant(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                onClick={handleExtend}
                className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-md"
              >
                Xác Nhận Gia Hạn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Doanh Nghiệp & Ép Gói */}
      {editTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                  Chỉnh Sửa Doanh Nghiệp
                </h3>
                <p className="text-xs text-slate-400">
                  Cập nhật thông tin và thiết lập quyền / ép gói cước
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTenant(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tên Doanh Nghiệp
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              {/* Thông tin gói gốc hiện tại */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Gói cước gốc của doanh nghiệp:
                </span>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {editTenant.package?.name ?? 'Gói Miễn Phí (Free)'}
                  </span>
                  <span className="text-slate-500">
                    {editTenant.paidUntil
                      ? `Đã mua đến: ${new Date(editTenant.paidUntil).toLocaleDateString('vi-VN')}`
                      : editTenant.trialEndsAt
                      ? `Hạn trial: ${new Date(editTenant.trialEndsAt).toLocaleDateString('vi-VN')}`
                      : 'Miễn phí vĩnh viễn'}
                  </span>
                </div>
              </div>

              {/* Chọn quyền ép gói */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Quyền truy cập / Ép gói cước
                </label>
                <select
                  value={editForm.forcedType}
                  onChange={(e) => setEditForm({ ...editForm, forcedType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="none">Theo gói gốc đã mua (Không ép gói)</option>
                  <option value="free">Ép sang Gói Free (Miễn phí)</option>
                  <option value="trial">Ép sang Dùng thử PRO (Trial)</option>
                  <option value="pro">Ép sang Gói PRO Doanh Nghiệp</option>
                  <option value="enterprise">Ép sang Gói Enterprise (Toàn quyền)</option>
                </select>
              </div>

              {/* Cấu hình thời hạn ép gói (chỉ hiện khi không chọn 'none') */}
              {editForm.forcedType !== 'none' && (
                <div className="space-y-3 p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-purple-600" />
                      Thời hạn ép gói
                    </span>
                    <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
                      {editForm.forcedDays === 0
                        ? 'Vĩnh viễn'
                        : editForm.forcedDays === -1
                        ? `Đến ${editForm.customUntilDate || '...'}`
                        : `+${editForm.forcedDays} ngày`}
                    </span>
                  </div>

                  {/* Nút chọn nhanh số ngày */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { days: 7, label: '7 Ngày' },
                      { days: 14, label: '14 Ngày' },
                      { days: 30, label: '30 Ngày' },
                      { days: 60, label: '60 Ngày' },
                      { days: 90, label: '90 Ngày' },
                      { days: 180, label: '6 Tháng' },
                      { days: 365, label: '1 Năm' },
                      { days: 0, label: 'Vĩnh viễn' },
                    ].map((preset) => (
                      <button
                        key={preset.days}
                        type="button"
                        onClick={() => setEditForm({ ...editForm, forcedDays: preset.days })}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition ${
                          editForm.forcedDays === preset.days
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-purple-400'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Hoặc chọn ngày cụ thể */}
                  <div className="pt-2 border-t border-purple-100 dark:border-purple-900/40 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-600 dark:text-slate-400">
                        Hoặc chọn ngày kết thúc cụ thể:
                      </span>
                      {editForm.forcedDays !== -1 && (
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, forcedDays: -1 })}
                          className="text-[11px] text-purple-600 hover:underline font-semibold"
                        >
                          Chọn ngày tùy ý
                        </button>
                      )}
                    </div>
                    {editForm.forcedDays === -1 && (
                      <input
                        type="date"
                        value={editForm.customUntilDate}
                        onChange={(e) =>
                          setEditForm({ ...editForm, customUntilDate: e.target.value, forcedDays: -1 })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-purple-300 dark:border-purple-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    )}
                  </div>

                  {/* Giải thích cơ chế bảo lưu gói gốc */}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed border-t border-purple-100 dark:border-purple-900/40 pt-2">
                    💡 <strong>Cơ chế ép gói:</strong> Trong thời hạn này, doanh nghiệp được hưởng trọn quyền của gói được ép. Gói gốc mà khách đã mua trước đó vẫn được giữ nguyên và thời gian vẫn tiếp tục trôi bình thường. Khi hết hạn ép gói, hệ thống sẽ tự động hoàn trả về gói cước gốc.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveEdit"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="isActiveEdit" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Doanh nghiệp đang kích hoạt hoạt động
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditTenant(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md transition"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

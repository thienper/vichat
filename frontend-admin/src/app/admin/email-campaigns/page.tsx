'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Plus,
  RefreshCw,
  Play,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  Layers,
  X,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import toast from 'react-hot-toast';

interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  htmlContent: string;
  targetAudience?: string;
  audienceType?: string;
  specificTenantIds?: string[];
  recurrence?: string;
  campaignType?: string;
  status: 'active' | 'paused' | 'completed';
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  createdAt: string;
  _count?: {
    recipients: number;
    logs: number;
  };
}

interface EmailLog {
  id: string;
  campaignId?: string;
  campaignName?: string;
  recipientEmail: string;
  tenantId?: string;
  tenantName?: string;
  subject: string;
  content: string;
  status: 'sent' | 'failed' | 'skipped';
  error?: string | null;
  triggerReason?: string | null;
  sentAt: string;
}

interface LogStats {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  last24h: number;
  successRate: number;
}

export default function AdminEmailCampaignsPage() {
  const router = useRouter();

  // Tab State
  const [activeTab, setActiveTab] = useState<'campaigns' | 'logs'>('campaigns');

  // Campaigns State (paginated via hook)
  const {
    items: campaigns,
    loading: campaignsLoading,
    page: campaignsPage,
    totalPages: campaignsTotalPages,
    total: campaignsTotal,
    setPage: setCampaignsPage,
    refresh: refreshCampaigns,
  } = usePaginatedList<EmailCampaign>('/admin/email/campaigns', {
    pageSize: 15,
    errorMessage: 'Không thể tải danh sách chiến dịch',
  });

  // Logs State
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logStats, setLogStats] = useState<LogStats>({
    total: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    last24h: 0,
    successRate: 100,
  });
  const [logStatusFilter, setLogStatusFilter] = useState<string>('all');
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogsCount, setTotalLogsCount] = useState(0);

  // Action Modals
  const [testModalCampaign, setTestModalCampaign] = useState<EmailCampaign | null>(null);
  const [testEmailInput, setTestEmailInput] = useState('');
  const [sendNowCampaign, setSendNowCampaign] = useState<EmailCampaign | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [previewLog, setPreviewLog] = useState<EmailLog | null>(null);

  // Load Logs
  const loadLogs = useCallback(async () => {
    try {
      setLogsLoading(true);
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: '15',
        status: logStatusFilter,
        search: logSearchQuery,
      }).toString();

      const [resLogs, resStats] = await Promise.all([
        AdminApiService.request<{ data: EmailLog[]; totalPages: number; total: number }>(`/admin/email/logs?${query}`),
        AdminApiService.request<LogStats>('/admin/email/logs/stats'),
      ]);

      setLogs(resLogs.data || []);
      setTotalPages(resLogs.totalPages || 1);
      setTotalLogsCount(resLogs.total || 0);
      if (resStats) setLogStats(resStats);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải lịch sử gửi thư');
    } finally {
      setLogsLoading(false);
    }
  }, [currentPage, logStatusFilter, logSearchQuery]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Actions
  const handleToggleStatus = async (id: string) => {
    try {
      await AdminApiService.request(`/admin/email/campaigns/${id}/toggle`, { method: 'PATCH' });
      toast.success('Đã cập nhật trạng thái chiến dịch');
      refreshCampaigns();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa chiến dịch này không?')) return;
    try {
      await AdminApiService.request(`/admin/email/campaigns/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa chiến dịch');
      refreshCampaigns();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa chiến dịch');
    }
  };

  const handleExecuteSendNow = async () => {
    if (!sendNowCampaign) return;
    try {
      setActionLoading(true);
      await AdminApiService.request(`/admin/email/campaigns/${sendNowCampaign.id}/send-now`, {
        method: 'POST',
      });
      toast.success(`Đã kích hoạt gửi chiến dịch "${sendNowCampaign.name}" trong tiến trình nền!`);
      setSendNowCampaign(null);
      refreshCampaigns();
      loadLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi kích hoạt chiến dịch');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testModalCampaign || !testEmailInput.trim()) return;

    try {
      setActionLoading(true);
      await AdminApiService.request(`/admin/email/campaigns/${testModalCampaign.id}/send-test`, {
        method: 'POST',
        body: JSON.stringify({ email: testEmailInput.trim() }),
      });
      toast.success(`Đã gửi email thử nghiệm tới ${testEmailInput}`);
      setTestModalCampaign(null);
      loadLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi gửi email thử nghiệm');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendLog = async (logId: string) => {
    try {
      await AdminApiService.request(`/admin/email/logs/${logId}/resend`, { method: 'POST' });
      toast.success('Đã gửi lại email thành công');
      loadLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Gửi lại email thất bại');
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!window.confirm('Xóa bản ghi log này khỏi hệ thống?')) return;
    try {
      await AdminApiService.request(`/admin/email/logs/${logId}`, { method: 'DELETE' });
      toast.success('Đã xóa bản ghi log');
      loadLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa log');
    }
  };

  const getAudienceLabel = (aud?: string) => {
    switch (aud) {
      case 'new_users':
        return 'Người mới (≤ 7 ngày)';
      case 'long_time_free':
        return 'Khách Free (> 7 ngày)';
      case 'pro_users':
        return 'Khách hàng gói Pro';
      case 'enterprise_users':
        return 'Khách gói Enterprise';
      case 'near_expiration':
        return 'Sắp hết hạn (7 ngày)';
      case 'custom_tenants':
        return 'Danh sách Doanh nghiệp cụ thể';
      case 'all':
      default:
        return 'Tất cả khách hàng';
    }
  };

  const getRecurrenceLabel = (rec?: string) => {
    switch (rec) {
      case 'daily':
        return 'Hàng ngày';
      case 'weekly':
        return 'Hàng tuần';
      case 'monthly':
        return 'Hàng tháng';
      case 'none':
      default:
        return 'Không lặp';
    }
  };

  // Derived counts (chỉ mang tính tham khảo trong trang hiện tại — xem ghi chú
  // trên 2 stat-card bên dưới về lý do cần /admin/email/campaigns/stats).
  const activeCampaigns = campaigns.filter((c) => c.status === 'active').length;
  const completedCampaigns = campaigns.filter((c) => c.status === 'completed').length;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-in fade-in-50 duration-300">
      {/* Header Section matching Screenshot 4 */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Quản Lý Gửi Mail
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              Hệ thống Email ViChat
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Thiết lập các chiến dịch email định kỳ và theo dõi chi tiết lịch sử gửi thư tới các shop khách hàng.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              refreshCampaigns();
              loadLogs();
              toast.success('Đã làm mới dữ liệu');
            }}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
          <Link
            href="/admin/email-campaigns/new"
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Tạo Chiến Dịch
          </Link>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 p-1 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl w-fit border border-slate-300/40 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'campaigns'
              ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          Chiến Dịch Định Kỳ
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'campaigns'
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400'
                : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {campaignsTotal}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'logs'
              ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          Lịch Sử Gửi Mail (Logs)
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'logs'
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400'
                : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {logStats.total}
          </span>
        </button>
      </div>

      {/* ── TAB 1: CAMPAIGNS ── */}
      {activeTab === 'campaigns' && (
        <div className="space-y-6">
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Tổng Chiến Dịch — dùng total server-side */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Tổng Chiến Dịch</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{campaignsTotal}</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/60 p-3 rounded-2xl text-blue-600">
                <Layers className="w-6 h-6" />
              </div>
            </div>

            {/* Card 2 & 3: chỉ mang tính tham khảo trong trang hiện tại (chưa có
                endpoint stats phân theo trạng thái — nếu cần chính xác bổ sung
                /admin/email/campaigns/stats). */}
            {/* Card 2: Đang Hoạt Động */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Đang Hoạt Động (trang này)</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1.5">{activeCampaigns}</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3 rounded-2xl text-emerald-600">
                <Play className="w-6 h-6" />
              </div>
            </div>

            {/* Card 3: Đã Hoàn Thành */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Đã Hoàn Thành (trang này)</p>
                <p className="text-2xl font-bold text-blue-600 mt-1.5">{completedCampaigns}</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/60 p-3 rounded-2xl text-blue-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            {/* Card 4: Tổng Đã Gửi */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Tổng Đã Gửi</p>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1.5">{logStats.total}</p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-950/60 p-3 rounded-2xl text-purple-600">
                <Mail className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Campaigns Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            {campaignsLoading ? (
              <div className="p-8 text-center text-slate-400 text-xs">Đang tải danh sách chiến dịch...</div>
            ) : campaigns.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="bg-purple-50 dark:bg-purple-950/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-purple-600">
                  <Mail className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Chưa có chiến dịch nào</h3>
                <p className="mt-1 text-slate-500 text-xs max-w-sm mx-auto">
                  Bắt đầu tạo chiến dịch gửi email tự động đầu tiên cho các shop và khách hàng của bạn.
                </p>
                <Link
                  href="/admin/email-campaigns/new"
                  className="mt-5 inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition"
                >
                  <Plus className="w-4 h-4" />
                  Tạo Chiến Dịch Mới
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">Chiến Dịch</th>
                      <th className="p-4">Tiêu Đề Email</th>
                      <th className="p-4">Đối Tượng</th>
                      <th className="p-4">Vòng Lặp</th>
                      <th className="p-4">Trạng Thái</th>
                      <th className="p-4">Lần Gửi Tiếp Theo</th>
                      <th className="p-4 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                    {campaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-4">
                          <strong className="block text-slate-900 dark:text-white text-sm">{camp.name}</strong>
                          {camp.lastRunAt ? (
                            <span className="text-slate-400 text-[10px]">
                              Lần gửi trước: {new Date(camp.lastRunAt).toLocaleString('vi-VN')}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">Chưa từng gửi</span>
                          )}
                        </td>
                        <td className="p-4 max-w-xs">
                          <span className="truncate block font-medium" title={camp.subject}>
                            {camp.subject}
                          </span>
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/40 font-semibold text-[11px]">
                            {getAudienceLabel(camp.targetAudience || camp.audienceType)}
                          </span>
                        </td>
                        <td className="p-4 font-medium text-slate-600 dark:text-slate-300">
                          {getRecurrenceLabel(camp.recurrence)}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] border ${
                              camp.status === 'active'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : camp.status === 'paused'
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                camp.status === 'active'
                                  ? 'bg-emerald-500'
                                  : camp.status === 'paused'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-400'
                              }`}
                            />
                            {camp.status === 'active'
                              ? 'Đang chạy'
                              : camp.status === 'paused'
                              ? 'Tạm dừng'
                              : 'Đã xong'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 font-medium whitespace-nowrap">
                          {camp.status === 'completed'
                            ? '—'
                            : camp.nextRunAt
                            ? new Date(camp.nextRunAt).toLocaleString('vi-VN')
                            : '—'}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Run Now Button */}
                            <button
                              onClick={() => setSendNowCampaign(camp)}
                              className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-semibold hover:bg-purple-100 transition inline-flex items-center gap-1"
                              title="Kích hoạt chạy ngay chiến dịch này"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              Chạy ngay
                            </button>

                            {/* Test Send Button */}
                            <button
                              onClick={() => {
                                setTestModalCampaign(camp);
                                setTestEmailInput('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-100 transition inline-flex items-center gap-1"
                              title="Gửi email mẫu thử nghiệm"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              Gửi thử
                            </button>

                            {/* Toggle Status */}
                            {camp.status !== 'completed' && (
                              <button
                                onClick={() => handleToggleStatus(camp.id)}
                                className={`px-2.5 py-1.5 rounded-lg font-semibold border transition ${
                                  camp.status === 'active'
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                }`}
                              >
                                {camp.status === 'active' ? 'Tạm dừng' : 'Kích hoạt'}
                              </button>
                            )}

                            {/* Edit */}
                            <Link
                              href={`/admin/email-campaigns/${camp.id}/edit`}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Chỉnh sửa chiến dịch"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Link>

                            {/* Delete */}
                            <button
                              onClick={() => handleDeleteCampaign(camp.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                              title="Xóa chiến dịch"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              page={campaignsPage}
              totalPages={campaignsTotalPages}
              total={campaignsTotal}
              onChange={setCampaignsPage}
              label="chiến dịch"
            />
          </div>
        </div>
      )}

      {/* ── TAB 2: LOGS ── */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          {/* Logs Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
              <span className="text-slate-400 text-xs">Tổng Lượt Gửi</span>
              <strong className="block text-xl text-slate-900 dark:text-white font-bold mt-1">
                {logStats.total}
              </strong>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
              <span className="text-emerald-500 text-xs font-semibold">Thành Công</span>
              <strong className="block text-xl text-emerald-600 font-bold mt-1">
                {logStats.sent}
              </strong>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
              <span className="text-red-500 text-xs font-semibold">Thất Bại</span>
              <strong className="block text-xl text-red-600 font-bold mt-1">
                {logStats.failed}
              </strong>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
              <span className="text-purple-500 text-xs font-semibold">24h Qua</span>
              <strong className="block text-xl text-purple-600 dark:text-purple-400 font-bold mt-1">
                {logStats.last24h}
              </strong>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center col-span-2 sm:col-span-1">
              <span className="text-blue-500 text-xs font-semibold">Tỷ Lệ Thành Công</span>
              <strong className="block text-xl text-blue-600 font-bold mt-1">
                {logStats.successRate}%
              </strong>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => {
                  setLogSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm log theo email, tiêu đề, tên doanh nghiệp..."
                className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex items-center gap-2">
              {['all', 'sent', 'failed', 'skipped'].map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setLogStatusFilter(st);
                    setCurrentPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    logStatusFilter === st
                      ? 'bg-purple-600 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {st === 'all' ? 'Tất cả' : st === 'sent' ? 'Thành công' : st === 'failed' ? 'Thất bại' : 'Bỏ qua'}
                </button>
              ))}
            </div>
          </div>

          {/* Logs Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            {logsLoading ? (
              <div className="p-8 text-center text-slate-400 text-xs">Đang tải lịch sử gửi thư...</div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">Không có bản ghi log nào phù hợp.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">Thời Gian Gửi</th>
                      <th className="p-4">Chiến Dịch</th>
                      <th className="p-4">Doanh Nghiệp / Email</th>
                      <th className="p-4">Tiêu Đề Email</th>
                      <th className="p-4">Trạng Thái</th>
                      <th className="p-4 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                          {new Date(log.sentAt).toLocaleString('vi-VN')}
                        </td>
                        <td className="p-4 font-semibold text-slate-900 dark:text-white">
                          {log.campaignName || 'Thư trực tiếp'}
                        </td>
                        <td className="p-4">
                          <span className="font-semibold block text-slate-900 dark:text-white">
                            {log.tenantName || '—'}
                          </span>
                          <span className="text-purple-600 font-mono text-[11px]">{log.recipientEmail}</span>
                        </td>
                        <td className="p-4 max-w-xs">
                          <span className="truncate block" title={log.subject}>
                            {log.subject}
                          </span>
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          {log.status === 'sent' ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Thành công
                            </span>
                          ) : log.status === 'failed' ? (
                            <span
                              className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 px-2.5 py-1 rounded-full font-bold text-[11px]"
                              title={log.error || ''}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Thất bại
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2.5 py-1 rounded-full font-bold text-[11px]">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Bỏ qua
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setPreviewLog(log)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold"
                            >
                              Xem thư
                            </button>
                            {log.status === 'failed' && (
                              <button
                                onClick={() => handleResendLog(log.id)}
                                className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-semibold"
                              >
                                Gửi lại
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Hiển thị trang <strong>{currentPage}</strong> / <strong>{totalPages}</strong> (Tổng {totalLogsCount} bản ghi)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
                  >
                    Trang trước
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
                  >
                    Trang sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: PREVIEW EMAIL HTML */}
      {previewLog && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Xem Chi Tiết Email Đã Gửi</h3>
                <p className="text-xs text-slate-400">Thời gian gửi: {new Date(previewLog.sentAt).toLocaleString('vi-VN')}</p>
              </div>
              <button onClick={() => setPreviewLog(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3.5 bg-purple-50/40 dark:bg-purple-950/20 border-b border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <div><strong>Người nhận:</strong> <span className="font-mono text-purple-600">{previewLog.recipientEmail}</span> ({previewLog.tenantName || 'Shop'})</div>
              <div><strong>Tiêu đề:</strong> {previewLog.subject}</div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/30 dark:bg-slate-950">
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
                dangerouslySetInnerHTML={{ __html: previewLog.content || '<p>Không có nội dung</p>' }}
              />
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setPreviewLog(null)}
                className="px-5 py-2 text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: SEND TEST EMAIL */}
      {testModalCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Gửi Email Thử Nghiệm (Test Send)</h3>
            <form onSubmit={handleSendTestEmail} className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-2">
                  Chiến dịch: <strong className="text-purple-600">{testModalCampaign.name}</strong>
                </p>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Địa Chỉ Email Nhận Thử Nghiệm *
                </label>
                <input
                  type="email"
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  placeholder="admin@example.com"
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTestModalCampaign(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-purple-600 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  {actionLoading ? 'Đang gửi...' : 'Gửi Thử Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CONFIRM SEND NOW */}
      {sendNowCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Xác Nhận Kích Hoạt Chiến Dịch Ngay</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bạn có chắc chắn muốn kích hoạt gửi email cho chiến dịch{' '}
              <strong className="text-purple-600 font-bold">&quot;{sendNowCampaign.name}&quot;</strong> ngay bây giờ?
            </p>
            <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-xl text-xs space-y-1 text-slate-600 dark:text-slate-400 border border-purple-100 dark:border-purple-900/30">
              <div><strong>Đối tượng:</strong> {getAudienceLabel(sendNowCampaign.targetAudience || sendNowCampaign.audienceType)}</div>
              <div><strong>Tiêu đề:</strong> {sendNowCampaign.subject}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSendNowCampaign(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleExecuteSendNow}
                disabled={actionLoading}
                className="px-5 py-2 bg-purple-600 text-white rounded-xl text-xs font-semibold shadow-md flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {actionLoading ? 'Đang kích hoạt...' : 'Xác Nhận & Gửi Ngay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

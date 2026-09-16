'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck,
  Search,
  RefreshCw,
  Phone,
  Mail,
  Building,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Trash2,
  Copy,
  Check,
  Filter,
  Save,
  X,
  Sparkles,
  Tag,
  FileText,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import toast from 'react-hot-toast';

interface DemoBookingItem {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  companyName?: string;
  businessScale?: string;
  notes?: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  source?: string;
  bannerId?: string;
  adminNotes?: string;
  processedBy?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface BookingStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  cancelled: number;
}

const STATUS_CONFIG = {
  pending: {
    label: 'Đang chờ xử lý',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    dot: 'bg-amber-500',
    icon: Clock,
  },
  processing: {
    label: 'Đang xử lý',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
    dot: 'bg-blue-500',
    icon: RefreshCw,
  },
  completed: {
    label: 'Hoàn thành',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Hủy',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
    dot: 'bg-rose-500',
    icon: XCircle,
  },
};

const SCALE_LABELS: Record<string, string> = {
  small: 'Dưới 5 nhân viên (Shop nhỏ)',
  sme: '5 - 20 nhân viên (SME)',
  enterprise: 'Trên 20 nhân viên (Doanh nghiệp lớn)',
};

export default function DemoBookingsAdminPage() {
  const [items, setItems] = useState<DemoBookingItem[]>([]);
  const [stats, setStats] = useState<BookingStats>({
    total: 0,
    pending: 0,
    processing: 0,
    completed: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);

  // Modal State
  const [selectedBooking, setSelectedBooking] = useState<DemoBookingItem | null>(null);
  const [editStatus, setEditStatus] = useState<string>('pending');
  const [editAdminNotes, setEditAdminNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [bookingsRes, statsRes] = await Promise.all([
        AdminApiService.getDemoBookings({
          page,
          limit: 15,
          status: selectedStatus,
          search: searchQuery,
        }),
        AdminApiService.getDemoBookingStats(),
      ]);

      setItems(bookingsRes.items || []);
      setTotalPages(bookingsRes.totalPages || 1);
      setTotalItems(bookingsRes.total || 0);
      setStats(statsRes || { total: 0, pending: 0, processing: 0, completed: 0, cancelled: 0 });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách đặt lịch';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, selectedStatus, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleQuickStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      await AdminApiService.updateDemoBookingStatus(bookingId, newStatus);
      toast.success(`Đã đổi trạng thái sang "${STATUS_CONFIG[newStatus as keyof typeof STATUS_CONFIG]?.label || newStatus}"`);
      fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đổi trạng thái thất bại';
      toast.error(msg);
    }
  };

  const handleDeleteBooking = async (booking: DemoBookingItem) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa yêu cầu đặt lịch của khách "${booking.fullName}"?`)) {
      return;
    }

    try {
      await AdminApiService.deleteDemoBooking(booking.id);
      toast.success('Đã xóa yêu cầu đặt lịch thành công');
      if (selectedBooking?.id === booking.id) {
        setSelectedBooking(null);
      }
      fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Xóa yêu cầu thất bại';
      toast.error(msg);
    }
  };

  const handleOpenDetailModal = (booking: DemoBookingItem) => {
    setSelectedBooking(booking);
    setEditStatus(booking.status);
    setEditAdminNotes(booking.adminNotes || '');
  };

  const handleSaveModalChanges = async () => {
    if (!selectedBooking) return;
    try {
      setIsSaving(true);
      await AdminApiService.updateDemoBookingStatus(
        selectedBooking.id,
        editStatus,
        editAdminNotes,
      );
      toast.success('Đã cập nhật thông tin xử lý thành công');
      setSelectedBooking(null);
      fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Cập nhật thất bại';
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success(`Đã sao chép: ${text}`);
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/20">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                Khách Hàng Đặt Lịch Demo
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tiếp nhận, liên hệ và chăm sóc khách hàng đăng ký trải nghiệm giải pháp ViChat
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchData()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800/80 transition shadow-xs cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-600' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* ── 2. KPI Summary Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total */}
        <div
          onClick={() => { setSelectedStatus('all'); setPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedStatus === 'all'
              ? 'bg-purple-50/60 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tổng yêu cầu</span>
            <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">
            {stats.total}
          </p>
        </div>

        {/* Pending */}
        <div
          onClick={() => { setSelectedStatus('pending'); setPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedStatus === 'pending'
              ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Đang chờ xử lý</span>
            <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-2xl font-black text-amber-700 dark:text-amber-400">
              {stats.pending}
            </p>
            {stats.pending > 0 && (
              <span className="text-[10.5px] font-bold text-amber-600 bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 rounded-full">
                Cần gọi
              </span>
            )}
          </div>
        </div>

        {/* Processing */}
        <div
          onClick={() => { setSelectedStatus('processing'); setPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedStatus === 'processing'
              ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">Đang xử lý</span>
            <span className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-300">
              <RefreshCw className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-black text-blue-700 dark:text-blue-400 mt-2">
            {stats.processing}
          </p>
        </div>

        {/* Completed */}
        <div
          onClick={() => { setSelectedStatus('completed'); setPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedStatus === 'completed'
              ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Hoàn thành</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-2">
            {stats.completed}
          </p>
        </div>

        {/* Cancelled */}
        <div
          onClick={() => { setSelectedStatus('cancelled'); setPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer col-span-2 sm:col-span-1 ${
            selectedStatus === 'cancelled'
              ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 shadow-xs'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">Đã hủy</span>
            <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300">
              <XCircle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-2">
            {stats.cancelled}
          </p>
        </div>
      </div>

      {/* ── 3. Filters & Search Bar ── */}
      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'pending', label: 'Chờ xử lý' },
              { id: 'processing', label: 'Đang xử lý' },
              { id: 'completed', label: 'Hoàn thành' },
              { id: 'cancelled', label: 'Đã hủy' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setSelectedStatus(tab.id); setPage(1); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedStatus === tab.id
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên, SĐT, email, tên shop..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs outline-none focus:border-purple-500 focus:bg-white dark:focus:bg-slate-900 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 4. Main Data Table ── */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-7 h-7 text-purple-600 animate-spin" />
            <span className="text-xs text-slate-500 font-semibold">Đang tải danh sách đặt lịch demo...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Không có yêu cầu đặt lịch nào
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || selectedStatus !== 'all'
                ? 'Không tìm thấy yêu cầu phù hợp với bộ lọc hiện tại. Thử xóa tìm kiếm hoặc chuyển tab.'
                : 'Chưa có khách hàng nào đăng ký đặt lịch demo từ landing page.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/30 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Khách Hàng</th>
                  <th className="py-3.5 px-4">Doanh Nghiệp / Shop</th>
                  <th className="py-3.5 px-4">Nhu Cầu & Ghi Chú</th>
                  <th className="py-3.5 px-4">Thời Gian Đăng Ký</th>
                  <th className="py-3.5 px-4">Trạng Thái Xử Lý</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {items.map((booking) => {
                  const cfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
                  const Icon = cfg.icon;

                  return (
                    <tr
                      key={booking.id}
                      className="hover:bg-purple-50/20 dark:hover:bg-purple-950/10 transition-colors"
                    >
                      {/* Khách hàng */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                            {booking.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {booking.fullName}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-mono flex items-center gap-1">
                                <Phone className="w-3 h-3 text-emerald-600" />
                                {booking.phone}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(booking.phone, `phone-${booking.id}`)}
                                className="text-slate-400 hover:text-purple-600 transition"
                                title="Sao chép SĐT"
                              >
                                {copiedId === `phone-${booking.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="truncate max-w-[160px] flex items-center gap-1">
                                <Mail className="w-3 h-3 text-indigo-500" />
                                {booking.email}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(booking.email, `email-${booking.id}`)}
                                className="text-slate-400 hover:text-purple-600 transition"
                                title="Sao chép Email"
                              >
                                {copiedId === `email-${booking.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Doanh nghiệp & Quy mô */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                            {booking.companyName || 'Chưa cung cấp'}
                          </span>
                          {booking.businessScale && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {SCALE_LABELS[booking.businessScale] || booking.businessScale}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Nhu cầu & Ghi chú */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {booking.notes || <span className="text-slate-400 italic">Không có ghi chú thêm</span>}
                        </p>
                        {booking.adminNotes && (
                          <div className="mt-1 text-[10.5px] text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Ghi chú Admin: {booking.adminNotes}</span>
                          </div>
                        )}
                      </td>

                      {/* Thời gian */}
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                        <span className="font-mono block">{formatDate(booking.createdAt)}</span>
                        <span className="text-[10px] text-slate-400">
                          Nguồn: {booking.source || 'Landing'}
                        </span>
                      </td>

                      {/* Trạng thái — Dropdown tùy chỉnh trực tiếp */}
                      <td className="py-3.5 px-4">
                        <select
                          value={booking.status}
                          onChange={(e) => handleQuickStatusChange(booking.id, e.target.value)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl border outline-none cursor-pointer transition shadow-2xs ${cfg.badge}`}
                        >
                          <option value="pending">⏳ Đang chờ xử lý</option>
                          <option value="processing">📞 Đang xử lý</option>
                          <option value="completed">✅ Hoàn thành</option>
                          <option value="cancelled">❌ Hủy</option>
                        </select>
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetailModal(booking)}
                            className="p-1.5 rounded-xl text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition cursor-pointer"
                            title="Xem chi tiết & Ghi chú xử lý"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(booking)}
                            className="p-1.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                            title="Xóa yêu cầu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ── */}
        {!loading && items.length > 0 && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Hiển thị <strong>{items.length}</strong> / <strong>{totalItems}</strong> yêu cầu
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold">
                Trang {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. Detail & Admin Notes Modal ── */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="relative max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center font-black">
                  {selectedBooking.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Chi Tiết Đặt Lịch: {selectedBooking.fullName}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Mã yêu cầu: #{selectedBooking.id.slice(0, 8)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Customer Contact Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400 block">Số điện thoại</span>
                    <a
                      href={`tel:${selectedBooking.phone}`}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 mt-0.5"
                    >
                      <Phone className="w-3 h-3" />
                      {selectedBooking.phone}
                    </a>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-slate-400 block">Email</span>
                    <a
                      href={`mailto:${selectedBooking.email}`}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 mt-0.5 truncate"
                    >
                      <Mail className="w-3 h-3" />
                      {selectedBooking.email}
                    </a>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400 block">Doanh nghiệp / Cửa hàng</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                      {selectedBooking.companyName || 'Chưa cung cấp'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-slate-400 block">Quy mô</span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block mt-0.5">
                      {SCALE_LABELS[selectedBooking.businessScale || ''] || selectedBooking.businessScale || 'Chưa rõ'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Notes */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nhu cầu tư vấn & Ghi chú từ khách hàng
                </label>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedBooking.notes || 'Khách hàng không để lại ghi chú cụ thể.'}
                </div>
              </div>

              {/* Status Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Trạng thái xử lý *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'pending', label: '⏳ Đang chờ xử lý' },
                    { id: 'processing', label: '📞 Đang xử lý' },
                    { id: 'completed', label: '✅ Hoàn thành' },
                    { id: 'cancelled', label: '❌ Hủy' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setEditStatus(s.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                        editStatus === s.id
                          ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin Internal Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Ghi chú nội bộ của Quản Trị Viên (Admin Notes)
                </label>
                <textarea
                  rows={3}
                  placeholder="Ví dụ: Đã gọi qua Zalo lúc 14:00, khách hẹn demo qua Google Meet vào 10:00 ngày mai..."
                  value={editAdminNotes}
                  onChange={(e) => setEditAdminNotes(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs outline-none focus:border-purple-500 transition resize-none"
                />
              </div>

              {/* Processed Info */}
              {selectedBooking.processedBy && (
                <div className="text-[11px] text-slate-400 space-y-0.5">
                  <p>Xử lý gần nhất bởi: <strong className="text-slate-600 dark:text-slate-300">{selectedBooking.processedBy}</strong></p>
                  {selectedBooking.processedAt && (
                    <p>Thời gian: {formatDate(selectedBooking.processedAt)}</p>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleDeleteBooking(selectedBooking)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
              >
                Xóa yêu cầu
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Hủy bỏ
                </button>

                <button
                  type="button"
                  onClick={handleSaveModalChanges}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-600/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Lưu Cập Nhật</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LifeBuoy,
  Loader2,
  Search,
  Send,
  Lock,
  Building2,
  User,
  ShieldCheck,
  EyeOff,
  Inbox,
  MessageSquare,
  ArrowLeft,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  AdminTicketService,
  SupportTicket,
  TicketReply,
} from '@/services/admin-ticket.service';
import { getAdminSocket } from '@/lib/socket';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'open', label: 'Chờ xử lý (Mở)' },
  { key: 'in_progress', label: 'Đang giải quyết' },
  { key: 'resolved', label: 'Đã giải quyết' },
  { key: 'closed', label: 'Đã đóng' },
];

const CATEGORY_LABELS: Record<string, string> = {
  general: 'Hỗ trợ chung',
  billing: 'Thanh toán & Gói cước',
  bug: 'Báo lỗi kỹ thuật',
  feature_request: 'Góp ý tính năng',
  security: 'Bảo mật & Tài khoản',
};

const PRIORITY_BADGES: Record<string, { label: string; className: string }> = {
  low: { label: 'Thấp', className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400' },
  medium: { label: 'Trung bình', className: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' },
  high: { label: 'Cao', className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
  critical: { label: 'Khẩn cấp', className: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold' },
};

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Reply form state
  const [replyContent, setReplyContent] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Tải chi tiết ticket khi click vào
  const loadTicketDetail = useCallback(async (id: string) => {
    try {
      setDetailLoading(true);
      const detail = await AdminTicketService.getTicketDetail(id);
      setActiveTicket(detail);
    } catch (err: unknown) {
      console.error('Lỗi tải chi tiết ticket:', err);
      toast.error('Không thể tải chi tiết ticket');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Tải danh sách tickets (không phụ thuộc activeTicket để chống loop)
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await AdminTicketService.listTickets({
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setTickets(res.items);
    } catch (err: unknown) {
      console.error('Lỗi tải tickets admin:', err);
      toast.error('Không thể tải danh sách tickets');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Tự động cuộn xuống cuối tin nhắn
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTicket?.replies, activeTicket?.id]);

  // ───────────────────────── Realtime Socket.IO ─────────────────────────
  const activeTicketId = activeTicket?.id;

  useEffect(() => {
    const socket = getAdminSocket();

    if (activeTicketId) {
      socket.emit('join_ticket', { ticketId: activeTicketId });
    }

    // Nhận phản hồi tin nhắn từ người dùng
    const handleTicketReply = (reply: TicketReply) => {
      if (reply.ticketId === activeTicketId) {
        setActiveTicket((prev) => {
          if (!prev) return prev;
          if (prev.replies?.some((r) => r.id === reply.id)) return prev;
          return {
            ...prev,
            replies: [...(prev.replies || []), reply],
          };
        });
      }

      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== reply.ticketId) return t;
          return {
            ...t,
            _count: { replies: (t._count?.replies || 0) + 1 },
            updatedAt: new Date().toISOString(),
          };
        }),
      );

      if (reply.authorType === 'user') {
        toast('Có tin nhắn mới từ khách hàng!', { icon: '💬' });
      }
    };

    // Nhận thông báo có ticket mới được tạo
    const handleTicketCreated = (newTicket: SupportTicket) => {
      setTickets((prev) => [newTicket, ...prev]);
      toast.success(`Ticket mới: ${newTicket.subject}`, { icon: '🎫' });
    };

    // Nhận cập nhật trạng thái
    const handleStatusChanged = (data: { ticketId?: string; status: string; closedAt?: string; resolvedAt?: string }) => {
      const ticketId = data.ticketId || activeTicketId;
      if (ticketId === activeTicketId) {
        setActiveTicket((prev) =>
          prev
            ? {
                ...prev,
                status: data.status,
                closedAt: data.closedAt || prev.closedAt,
                resolvedAt: data.resolvedAt || prev.resolvedAt,
              }
            : prev,
        );
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: data.status,
              }
            : t,
        ),
      );
    };

    socket.on('ticket_reply', handleTicketReply);
    socket.on('admin_ticket_created', handleTicketCreated);
    socket.on('ticket_status_changed', handleStatusChanged);

    return () => {
      if (activeTicketId) {
        socket.emit('leave_ticket', { ticketId: activeTicketId });
      }
      socket.off('ticket_reply', handleTicketReply);
      socket.off('admin_ticket_created', handleTicketCreated);
      socket.off('ticket_status_changed', handleStatusChanged);
    };
  }, [activeTicketId]);

  // Gửi tin nhắn phản hồi từ Admin
  const handleSendReply = async () => {
    if (!replyContent.trim() || !activeTicket || isSending) return;

    try {
      setIsSending(true);
      const reply = await AdminTicketService.replyTicket(
        activeTicket.id,
        replyContent.trim(),
        isInternal,
      );

      setReplyContent('');
      setActiveTicket((prev) => {
        if (!prev) return prev;
        if (prev.replies?.some((r) => r.id === reply.id)) return prev;
        return {
          ...prev,
          replies: [...(prev.replies || []), reply],
        };
      });

      // Nếu trạng thái trước đó là open thì chuyển thành in_progress
      if (activeTicket.status === 'open') {
        setActiveTicket((prev) => (prev ? { ...prev, status: 'in_progress' } : prev));
        setTickets((prev) =>
          prev.map((t) => (t.id === activeTicket.id ? { ...t, status: 'in_progress' } : t)),
        );
      }

      toast.success(isInternal ? 'Đã lưu ghi chú nội bộ' : 'Đã gửi phản hồi tới khách hàng');
    } catch (err: unknown) {
      console.error('Lỗi gửi reply admin:', err);
      const msg = err instanceof Error ? err.message : 'Không thể gửi phản hồi';
      toast.error(msg);
    } finally {
      setIsSending(false);
    }
  };

  // Cập nhật trạng thái ticket
  const handleStatusChange = async (newStatus: string) => {
    if (!activeTicket || isUpdatingStatus || activeTicket.status === newStatus) return;

    if (newStatus === 'closed') {
      const confirmClose = window.confirm(
        'Bạn có chắc chắn muốn đóng ticket này? Lưu ý: Theo quy định, 1 ticket đã đóng trong 24h thì người dùng không được mở lại nữa.',
      );
      if (!confirmClose) return;
    }

    try {
      setIsUpdatingStatus(true);
      const updated = await AdminTicketService.updateStatus(activeTicket.id, newStatus);
      setActiveTicket((prev) =>
        prev ? { ...prev, status: newStatus, closedAt: updated.closedAt, resolvedAt: updated.resolvedAt } : prev,
      );
      setTickets((prev) =>
        prev.map((t) => (t.id === activeTicket.id ? { ...t, status: newStatus } : t)),
      );
      toast.success(`Đã cập nhật trạng thái: ${newStatus}`);
    } catch (err: unknown) {
      console.error('Lỗi cập nhật trạng thái:', err);
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái';
      toast.error(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase().trim();
    return (
      t.subject.toLowerCase().includes(term) ||
      (t.tenantName && t.tenantName.toLowerCase().includes(term))
    );
  });

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-4 select-none">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          {/* Nút quay lại bảng khi đang ở dạng chia đôi xem chi tiết */}
          {activeTicket && (
            <button
              onClick={() => setActiveTicket(null)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title="Quay lại danh sách bảng"
            >
              <ArrowLeft className="w-4 h-4 text-violet-600" />
              <span>Quay lại bảng</span>
            </button>
          )}

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-violet-600" />
              Trung Tâm Hỗ Trợ Kỹ Thuật (Support Tickets)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTicket
                ? `Đang trao đổi trực tiếp với khách hàng #${activeTicket.id.slice(0, 8).toUpperCase()}`
                : 'Tiếp nhận và xử lý các sự cố, yêu cầu tính năng từ khách hàng và doanh nghiệp.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800/60">
            Tổng cộng: {tickets.length} ticket
          </div>

          <button
            onClick={fetchTickets}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Filter & Search Bar (Chỉ hiển thị thanh filter độc lập khi ở dạng bảng) ── */}
      {!activeTicket && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0F172A] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/60'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[280px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tiêu đề hoặc doanh nghiệp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>
      )}

      {/* ── NỘI DUNG CHÍNH: KẾT HỢP DẠNG BẢNG & DẠNG CHIA ĐÔI ── */}
      {!activeTicket ? (
        /* 1. KHI CHƯA CHỌN TICKET: HIỂN THỊ DẠNG BẢNG TỔNG QUAN (FULL-WIDTH TABLE) */
        <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/70 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Tiêu Đề Yêu Cầu
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Doanh Nghiệp
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Danh Mục
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Mức Độ
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Trạng Thái
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                    Ngày Gửi
                  </th>
                  <th className="py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-[11px] text-right">
                    Hành Động
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
                      Đang tải danh sách ticket...
                    </td>
                  </tr>
                ) : filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-400">
                      <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      Không tìm thấy ticket nào phù hợp
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((t) => {
                    const priorityMeta = PRIORITY_BADGES[t.priority] || PRIORITY_BADGES.medium;

                    return (
                      <tr
                        key={t.id}
                        onClick={() => loadTicketDetail(t.id)}
                        className="hover:bg-violet-50/40 dark:hover:bg-slate-800/40 cursor-pointer transition-colors group"
                      >
                        {/* Tiêu đề & Preview */}
                        <td className="py-3.5 px-4 max-w-[280px]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold text-slate-400">
                              #TCK-{t.id.slice(0, 6).toUpperCase()}
                            </span>
                          </div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors line-clamp-1 mt-0.5">
                            {t.subject}
                          </p>
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {t.description}
                          </p>
                        </td>

                        {/* Doanh nghiệp */}
                        <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>{t.tenantName || t.tenantId}</span>
                          </div>
                        </td>

                        {/* Danh mục */}
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-[11px]">
                            {CATEGORY_LABELS[t.category] || t.category}
                          </span>
                        </td>

                        {/* Mức độ */}
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${priorityMeta.className}`}>
                            {priorityMeta.label}
                          </span>
                        </td>

                        {/* Trạng thái */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${
                              t.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : t.status === 'in_progress'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                : t.status === 'closed'
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>

                        {/* Ngày gửi */}
                        <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                          {formatDate(t.createdAt)}
                        </td>

                        {/* Hành động: Nút mở chat */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              loadTicketDetail(t.id);
                            }}
                            className="h-8 px-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs gap-1.5 shadow-sm shadow-violet-500/20 inline-flex items-center cursor-pointer transition-all"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Mở chat</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Hiển thị {filteredTickets.length} / {tickets.length} ticket</span>
            <span>Click vào bất kỳ dòng nào để mở khung chat dạng chia đôi</span>
          </div>
        </div>
      ) : (
        /* 2. KHI ĐÃ CLICK VÀO TICKET: CHUYỂN SANG DẠNG CHIA ĐÔI (SPLIT MASTER-DETAIL VIEW) */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 overflow-hidden">
          {/* Cột trái (Master): Danh sách ticket thu gọn kèm tìm kiếm & lọc */}
          <div className="lg:col-span-5 flex flex-col h-full rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Filter & Search Header */}
            <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo tiêu đề hoặc doanh nghiệp..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
                {STATUS_TABS.map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* List Items */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 p-2 space-y-1">
              {loading ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
                  Đang tải danh sách ticket...
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-xs font-medium text-slate-400">
                    Chưa có ticket nào phù hợp
                  </p>
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isSelected = activeTicket?.id === t.id;
                  const priorityMeta = PRIORITY_BADGES[t.priority] || PRIORITY_BADGES.medium;

                  return (
                    <div
                      key={t.id}
                      onClick={() => loadTicketDetail(t.id)}
                      className={`p-3.5 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-300 dark:border-violet-800/60 shadow-sm'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            {t.tenantName || t.tenantId}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {formatDate(t.createdAt)}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 mt-1">
                        {t.subject}
                      </h4>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase ${
                              t.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : t.status === 'in_progress'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                : t.status === 'closed'
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            }`}
                          >
                            {t.status}
                          </span>

                          <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-md ${priorityMeta.className}`}>
                            {priorityMeta.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <MessageSquare className="w-3 h-3" />
                          <span>{t._count?.replies || 0}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Cột phải (Detail): Toàn bộ khung chat trao đổi realtime */}
          <div className="lg:col-span-7 h-full flex flex-col min-h-0 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {detailLoading ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-violet-600" />
                Đang tải chi tiết ticket...
              </div>
            ) : (
              <div className="flex flex-col h-full bg-white dark:bg-[#0F172A] overflow-hidden">
                {/* Chat Header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 max-w-[65%]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        #TCK-{activeTicket.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                        {activeTicket.tenant?.name || activeTicket.tenantName || activeTicket.tenantId}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {CATEGORY_LABELS[activeTicket.category] || activeTicket.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {activeTicket.subject}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                      <label className="text-[11px] font-semibold text-slate-500">Trạng thái:</label>
                      <select
                        value={activeTicket.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        disabled={isUpdatingStatus}
                        className="text-xs font-bold bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                      >
                        <option value="open">Mở (Open)</option>
                        <option value="in_progress">Đang xử lý</option>
                        <option value="resolved">Đã giải quyết</option>
                        <option value="closed">Đã đóng</option>
                      </select>
                    </div>

                    {/* Nút đóng xem chi tiết để quay lại bảng */}
                    <button
                      onClick={() => setActiveTicket(null)}
                      title="Đóng chi tiết (Quay lại bảng)"
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 24H Rule Warning if closed */}
                {activeTicket.status === 'closed' && (
                  <div className="p-3 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-center gap-2 px-4 shrink-0">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      Ticket này đã đóng. Theo quy định, người dùng trong vòng 24h sẽ không thể mở lại ticket này.
                    </span>
                  </div>
                )}

                {/* Chat Messages Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-slate-50/40 dark:bg-slate-950/30">
                  {/* Yêu cầu ban đầu từ người dùng (Hiển thị bên TRÁI từ góc nhìn Admin) */}
                  <div className="flex gap-3 max-w-[85%]">
                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {activeTicket.creator?.displayName || 'Khách hàng'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDate(activeTicket.createdAt)}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                          Yêu cầu ban đầu
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl rounded-tl-none bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 shadow-sm leading-relaxed whitespace-pre-wrap">
                        {activeTicket.description}
                      </div>
                    </div>
                  </div>

                  {/* Danh sách phản hồi (Lọc bỏ reply trùng lặp theo ID và trùng nội dung với description) */}
                  {(() => {
                    const seenIds = new Set<string>();
                    return (activeTicket.replies || [])
                      .filter((reply) => {
                        if (!reply.id || seenIds.has(reply.id)) return false;
                        seenIds.add(reply.id);
                        return reply.content.trim() !== activeTicket.description.trim();
                      })
                      .map((reply) => {
                        const isAdmin = reply.authorType === 'admin';
                        const isInternalNote = reply.isInternal;

                        return (
                          <div
                            key={reply.id}
                            className={`flex gap-3 max-w-[85%] ${
                              isInternalNote
                                ? 'mx-auto w-full max-w-xl justify-center'
                                : isAdmin
                                ? 'ml-auto flex-row-reverse'
                                : 'mr-auto'
                            }`}
                          >
                            {/* Avatar */}
                            {!isInternalNote && (
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white ${
                                  isAdmin ? 'bg-violet-600 shadow-sm shadow-violet-500/30' : 'bg-slate-600'
                                }`}
                              >
                                {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                              </div>
                            )}

                            {/* Content */}
                            <div
                              className={`space-y-1 ${
                                isInternalNote
                                  ? 'w-full max-w-xl'
                                  : isAdmin
                                  ? 'items-end text-right'
                                  : ''
                              }`}
                            >
                              <div className={`flex items-center gap-2 ${isAdmin && !isInternalNote ? 'justify-end' : ''}`}>
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                  {isInternalNote ? (
                                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                                      <EyeOff className="w-3.5 h-3.5" />
                                      Ghi chú nội bộ SuperAdmin
                                    </span>
                                  ) : isAdmin ? (
                                    'SuperAdmin (Bạn)'
                                  ) : (
                                    reply.author?.name || 'Khách hàng'
                                  )}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatDate(reply.createdAt)}
                                </span>
                              </div>

                              <div
                                className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap shadow-sm text-left ${
                                  isInternalNote
                                    ? 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 rounded-xl'
                                    : isAdmin
                                    ? 'rounded-tr-none bg-violet-600 text-white border border-violet-500'
                                    : 'rounded-tl-none bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {reply.content}
                              </div>
                            </div>
                          </div>
                        );
                      });
                  })()}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input Box */}
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-2">
                  {/* Internal note switch */}
                  <div className="flex items-center justify-between px-1">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                        className="rounded text-violet-600 focus:ring-violet-500 h-3.5 w-3.5"
                      />
                      <span>Ghi chú nội bộ (Khách hàng sẽ KHÔNG thấy tin nhắn này)</span>
                    </label>

                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Socket Realtime Live
                    </span>
                  </div>

                  <div className="relative flex items-end gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5 focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-500">
                    <textarea
                      rows={2}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                      placeholder={
                        isInternal
                          ? 'Nhập ghi chú kỹ thuật nội bộ (chỉ admin nhìn thấy)...'
                          : 'Nhập tin nhắn giải đáp gửi cho khách hàng (Enter để gửi)...'
                      }
                      className="w-full bg-transparent border-0 focus:outline-none text-xs resize-none placeholder:text-slate-400 p-1 text-slate-800 dark:text-slate-200"
                    />

                    <button
                      onClick={handleSendReply}
                      disabled={!replyContent.trim() || isSending}
                      className={`h-8 px-3 rounded-lg text-white text-xs font-bold gap-1 shrink-0 flex items-center justify-center transition-all ${
                        isInternal
                          ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                          : 'bg-violet-600 hover:bg-violet-700 shadow-violet-500/20'
                      } disabled:opacity-40 cursor-pointer`}
                    >
                      {isSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          {isInternal ? 'Lưu ghi chú' : 'Gửi'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

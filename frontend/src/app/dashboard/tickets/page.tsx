'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import {
  LifeBuoy,
  Plus,
  Search,
  Loader2,
  MessageSquare,
  Inbox,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  SupportTicket,
  TicketReply,
  TicketService,
} from '@/services/ticket.service';
import { getInboxSocket } from '@/lib/socket';
import { playNotificationSound } from '@/lib/sound';
import { CreateTicketModal } from './_components/CreateTicketModal';
import { TicketChatPane } from './_components/TicketChatPane';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'open', label: 'Đang mở' },
  { key: 'in_progress', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Đã giải quyết' },
  { key: 'closed', label: 'Đã đóng' },
];

export default function TicketsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
          <span className="text-xs font-semibold">Đang tải Trung tâm Hỗ trợ...</span>
        </div>
      }
    >
      <TicketsContent />
    </Suspense>
  );
}

function TicketsContent() {
  const searchParams = useSearchParams();
  const initialTicketId = searchParams.get('id');

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(initialTicketId);
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState(!!initialTicketId);

  // 1. Tải danh sách tickets (chỉ chạy khi statusFilter hoặc search thay đổi)
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    TicketService.listTickets({
      status: statusFilter !== 'all' ? statusFilter : undefined,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (!isMounted) return;
        setTickets(res.items);
        setLoading(false);

        // Tự động chọn ticket nếu chưa chọn hoặc ticket cũ không còn trong list
        setSelectedTicketId((prev) => {
          if (prev && res.items.some((t) => t.id === prev)) return prev;
          return res.items[0]?.id || null;
        });
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error('Lỗi tải danh sách tickets:', err);
        toast.error('Không thể tải danh sách ticket hỗ trợ');
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [statusFilter, search]);

  // 2. Tải chi tiết ticket (chỉ chạy khi selectedTicketId thay đổi)
  useEffect(() => {
    if (!selectedTicketId) {
      setActiveTicket(null);
      return;
    }

    let isMounted = true;
    setDetailLoading(true);

    TicketService.getTicketDetail(selectedTicketId)
      .then((detail) => {
        if (!isMounted) return;
        setActiveTicket(detail);
        setDetailLoading(false);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error('Lỗi tải chi tiết ticket:', err);
        toast.error('Không thể tải chi tiết ticket');
        setDetailLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedTicketId]);

  // ───────────────────────── Realtime Socket.IO ─────────────────────────
  const activeTicketId = activeTicket?.id;

  useEffect(() => {
    if (!activeTicketId) return;

    const socket = getInboxSocket();
    socket.emit('join_ticket', { ticketId: activeTicketId });

    const handleTicketReply = (reply: TicketReply) => {
      playNotificationSound('system');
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
          const isNew = t.lastReply?.id !== reply.id;
          return {
            ...t,
            repliesCount: isNew ? (t.repliesCount || 0) + 1 : t.repliesCount,
            lastReply: reply,
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    };

    const handleStatusChanged = (data: { ticketId?: string; status: string; closedAt?: string }) => {
      const ticketId = data.ticketId || activeTicketId;
      const typedStatus = data.status as SupportTicket['status'];

      if (ticketId === activeTicketId) {
        setActiveTicket((prev) =>
          prev
            ? {
                ...prev,
                status: typedStatus,
                closedAt: data.closedAt || prev.closedAt,
              }
            : prev,
        );
      }

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: typedStatus,
                closedAt: data.closedAt || t.closedAt,
              }
            : t,
        ),
      );
    };

    socket.on('ticket_reply', handleTicketReply);
    socket.on('ticket_status_changed', handleStatusChanged);

    return () => {
      socket.emit('leave_ticket', { ticketId: activeTicketId });
      socket.off('ticket_reply', handleTicketReply);
      socket.off('ticket_status_changed', handleStatusChanged);
    };
  }, [activeTicketId]);

  const handleUpdateActiveTicket = (updated: Partial<SupportTicket>) => {
    if (!activeTicket) return;
    setActiveTicket((prev) => (prev ? { ...prev, ...updated } : prev));
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, ...updated } : t)),
    );
  };

  const handleAddReply = (reply: TicketReply) => {
    if (!activeTicket) return;
    setActiveTicket((prev) => {
      if (!prev) return prev;
      if (prev.replies?.some((r) => r.id === reply.id)) return prev;
      return {
        ...prev,
        replies: [...(prev.replies || []), reply],
      };
    });

    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== activeTicket.id) return t;
        const isNew = t.lastReply?.id !== reply.id;
        return {
          ...t,
          repliesCount: isNew ? (t.repliesCount || 0) + 1 : t.repliesCount,
          lastReply: reply,
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  };

  const handleSelectTicket = (id: string) => {
    setSelectedTicketId(id);
    setMobileShowDetail(true);
    if (typeof window !== 'undefined') {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get('id') !== id) {
        currentUrl.searchParams.set('id', id);
        window.history.replaceState(null, '', currentUrl.toString());
      }
    }
  };

  const handleTicketCreated = (newTicket: SupportTicket) => {
    setTickets((prev) => [newTicket, ...prev]);
    handleSelectTicket(newTicket.id);
  };

  const formatDateShort = (d: string) => {
    const date = new Date(d);
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden select-none bg-slate-50/50 dark:bg-slate-950/40">
      {/* ── Topbar (Header chuẩn hệ thống có Chuông Thông Báo & Tài Khoản) ── */}
      <Topbar title="Hỗ trợ & Ticket" />

      <div className="flex-1 flex flex-col min-h-0 p-2.5 sm:p-4 gap-2.5 sm:gap-3 overflow-hidden">
        {/* ── Top Action & Filter Bar ── */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div>
            <h1 className="text-base sm:text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
              <LifeBuoy className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 dark:text-indigo-400" />
              Trung Tâm Tiếp Nhận & Hỗ Trợ Kỹ Thuật
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              Trao đổi trực tiếp với SuperAdmin qua tin nhắn realtime. Giải đáp mọi thắc mắc và xử lý sự cố.
            </p>
          </div>

          <Button
            onClick={() => setIsModalOpen(true)}
            className="h-8 sm:h-9 px-3 sm:px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs gap-1.5 shadow-sm shadow-indigo-500/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Tạo ticket</span>
            <span className="hidden sm:inline">hỗ trợ mới</span>
          </Button>
        </div>

        {/* ── Main Split View ── */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0 overflow-hidden">
          {/* ── Left Column: Ticket List ── */}
          <div
            className={cn(
              "lg:col-span-5 flex flex-col h-full bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden",
              mobileShowDetail ? "hidden lg:flex" : "flex"
            )}
          >
            {/* Filter & Search Header */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Tìm kiếm ticket theo tiêu đề..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-8 text-xs bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg focus-visible:ring-indigo-500"
                />
              </div>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {STATUS_TABS.map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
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
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 p-1.5 space-y-1">
              {loading ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                  Đang tải danh sách ticket...
                </div>
              ) : tickets.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Không tìm thấy ticket nào
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsModalOpen(true)}
                    className="text-xs h-7 border-slate-200 dark:border-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Gửi yêu cầu đầu tiên
                  </Button>
                </div>
              ) : (
                tickets.map((t) => {
                  const isSelected = selectedTicketId === t.id;

                  return (
                    <div
                      key={t.id}
                      onClick={() => handleSelectTicket(t.id)}
                      className={`p-3 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60 shadow-sm'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          #TCK-{t.id.slice(0, 6).toUpperCase()}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDateShort(t.updatedAt || t.createdAt)}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1 mt-0.5">
                        {t.subject}
                      </h4>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-1">
                        {t.lastReply?.content || t.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                              t.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : t.status === 'in_progress'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                : t.status === 'closed'
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            }`}
                          >
                            {t.status === 'resolved'
                              ? 'Đã giải quyết'
                              : t.status === 'in_progress'
                              ? 'Đang xử lý'
                              : t.status === 'closed'
                              ? 'Đã đóng'
                              : 'Mở'}
                          </span>

                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${
                              t.priority === 'critical'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : t.priority === 'high'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {t.priority === 'critical' ? 'Khẩn cấp' : t.priority === 'high' ? 'Cao' : 'Thường'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <MessageSquare className="w-3 h-3" />
                          <span>{t.repliesCount || 1}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── Right Column: Ticket Chat Detail ── */}
          <div
            className={cn(
              "lg:col-span-7 h-full flex flex-col min-h-0",
              !mobileShowDetail ? "hidden lg:flex" : "flex"
            )}
          >
            {detailLoading ? (
              <div className="h-full flex flex-col items-center justify-center bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
                <Loader2 className="w-7 h-7 animate-spin mb-2 text-indigo-600" />
                Đang tải nội dung cuộc hội thoại...
              </div>
            ) : activeTicket ? (
              <TicketChatPane
                ticket={activeTicket}
                onUpdateTicket={handleUpdateActiveTicket}
                onAddReply={handleAddReply}
                onBack={() => setMobileShowDetail(false)}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3 shadow-inner">
                  <LifeBuoy className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Chọn một ticket để xem chi tiết
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                  Xem toàn bộ lịch sử tin nhắn phản hồi từ SuperAdmin hoặc tạo ticket mới để gửi yêu cầu hỗ trợ.
                </p>
                <Button
                  size="sm"
                  onClick={() => setIsModalOpen(true)}
                  className="mt-4 text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tạo ticket hỗ trợ mới
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Create Ticket Modal ── */}
      <CreateTicketModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleTicketCreated}
      />
    </div>
  );
}

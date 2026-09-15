'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  SupportTicket,
  TicketReply,
  TicketService,
} from '@/services/ticket.service';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  LifeBuoy,
  Send,
  Loader2,
  Lock,
  CheckCircle2,
  Clock,
  AlertCircle,
  Headphones,
  User,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface TicketChatPaneProps {
  ticket: SupportTicket;
  onUpdateTicket: (updated: Partial<SupportTicket>) => void;
  onAddReply: (reply: TicketReply) => void;
  onBack?: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  general: 'Hỗ trợ chung',
  billing: 'Thanh toán & Gói cước',
  bug: 'Báo lỗi kỹ thuật',
  feature_request: 'Góp ý tính năng',
  security: 'Bảo mật & Tài khoản',
};

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  low: { label: 'Thấp', className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
  medium: { label: 'Trung bình', className: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/50' },
  high: { label: 'Cao', className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' },
  critical: { label: 'Khẩn cấp', className: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 font-bold' },
};

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  open: { label: 'Đang mở', className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30', icon: Clock },
  in_progress: { label: 'Đang xử lý', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30', icon: LifeBuoy },
  resolved: { label: 'Đã giải quyết', className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30', icon: CheckCircle2 },
  closed: { label: 'Đã đóng (Khoá)', className: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/30', icon: Lock },
};

export function TicketChatPane({ ticket, onUpdateTicket, onAddReply, onBack }: TicketChatPaneProps) {
  const [content, setContent] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isClosed = ticket.status === 'closed';

  // Tự động cuộn xuống cuối khi có tin nhắn mới hoặc đổi ticket
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket.replies, ticket.id]);

  const handleSendReply = async () => {
    if (!content.trim() || isSending || isClosed) return;

    try {
      setIsSending(true);
      const reply = await TicketService.replyTicket(ticket.id, content.trim());
      setContent('');
      onAddReply(reply);
      // Nếu ticket đang resolved thì tự chuyển in_progress
      if (ticket.status === 'resolved') {
        onUpdateTicket({ status: 'in_progress' });
      }
    } catch (err: unknown) {
      console.error('Lỗi gửi phản hồi ticket:', err);
      const message = err instanceof Error ? err.message : 'Không thể gửi tin nhắn';
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  const handleCloseTicket = async () => {
    if (isClosed || isClosing) return;
    const confirm = window.confirm(
      'Bạn có chắc chắn muốn đóng ticket này? Lưu ý: Theo quy định, ticket đã đóng trong 24h sẽ không thể mở lại nữa.',
    );
    if (!confirm) return;

    try {
      setIsClosing(true);
      const updated = await TicketService.closeTicket(ticket.id);
      onUpdateTicket(updated);
      toast.success('Đã đóng ticket hỗ trợ thành công');
    } catch (err: unknown) {
      console.error('Lỗi đóng ticket:', err);
      const message = err instanceof Error ? err.message : 'Không thể đóng ticket';
      toast.error(message);
    } finally {
      setIsClosing(false);
    }
  };

  const statusMeta = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;
  const priorityMeta = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.medium;
  const StatusIcon = statusMeta.icon;

  const formatDate = (d: string | Date | null) => {
    if (!d) return '';
    const date = new Date(d);
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#0B1120] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* ── Header ── */}
      <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 backdrop-blur-md flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Quay lại danh sách ticket"
              className="lg:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shrink-0 transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-slate-400 dark:text-slate-500">
                #TCK-{ticket.id.slice(0, 8).toUpperCase()}
              </span>
              <Badge variant="outline" className={`text-[10px] py-0 px-2 font-semibold ${statusMeta.className} gap-1`}>
                <StatusIcon className="w-3 h-3" />
                {statusMeta.label}
              </Badge>
              <Badge variant="outline" className={`text-[10px] py-0 px-2 font-medium ${priorityMeta.className}`}>
                Ưu tiên: {priorityMeta.label}
              </Badge>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 px-2 py-0.5 rounded-md">
                {CATEGORY_LABELS[ticket.category] || ticket.category}
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight line-clamp-1">
              {ticket.subject}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isClosed ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCloseTicket}
              disabled={isClosing}
              className="text-xs h-8 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border-slate-200 dark:border-slate-700"
            >
              {isClosing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Lock className="w-3.5 h-3.5 mr-1" />}
              Đóng ticket
            </Button>
          ) : (
            <div className="text-[11px] text-slate-400 flex items-center gap-1 font-medium bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              Đã đóng {formatDate(ticket.closedAt ?? null)}
            </div>
          )}
        </div>
      </div>

      {/* ── Closed Warning Banner (Quy tắc 24h) ── */}
      {isClosed && (
        <div className="p-3 bg-amber-500/10 dark:bg-amber-950/30 border-b border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2.5 shrink-0 px-4">
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
          <p className="leading-relaxed">
            <span className="font-bold">Ticket này đã đóng:</span> Theo quy định hỗ trợ, 1 ticket đã đóng trong 24h thì không được mở lại nữa. Nếu cần hỗ trợ thêm vấn đề khác, bạn vui lòng tạo ticket mới.
          </p>
        </div>
      )}

      {/* ── Conversation Message History ── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-slate-50/40 dark:bg-slate-950/30">
        {/* Tin nhắn mở đầu từ người dùng (Hiển thị bên PHẢI vì người dùng là người gửi yêu cầu) */}
        <div className="flex gap-3 max-w-[85%] ml-auto flex-row-reverse">
          <Avatar className="w-8 h-8 rounded-full border border-indigo-400 shrink-0 mt-0.5 bg-indigo-600 text-white">
            <AvatarFallback className="text-xs font-bold bg-transparent text-white">
              <User className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1 items-end text-right">
            <div className="flex items-center gap-2 justify-end">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {ticket.creator?.name || 'Bạn'}
              </span>
              <span className="text-[10px] text-slate-400">
                {formatDate(ticket.createdAt)}
              </span>
              <Badge variant="outline" className="text-[9px] py-0 px-1.5 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50">
                Yêu cầu ban đầu
              </Badge>
            </div>
            <div className="p-3.5 rounded-2xl rounded-tr-none bg-indigo-600 text-white border border-indigo-500 text-left text-xs shadow-sm leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </div>
          </div>
        </div>

        {/* Danh sách các tin nhắn phản hồi qua lại (Lọc bỏ tin nhắn trùng lặp theo ID và trùng yêu cầu ban đầu) */}
        {(() => {
          const seenIds = new Set<string>();
          return (ticket.replies || [])
            .filter((reply) => {
              if (!reply.id || seenIds.has(reply.id)) return false;
              seenIds.add(reply.id);
              return reply.content.trim() !== ticket.description.trim();
            })
            .map((reply) => {
              const isAdmin = reply.authorType === 'admin';

              return (
                <div
                  key={reply.id}
                  className={`flex gap-3 max-w-[85%] ${isAdmin ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                >
              <Avatar
                className={`w-8 h-8 rounded-full border shrink-0 mt-0.5 ${
                  isAdmin
                    ? 'bg-violet-600 text-white border-violet-400 shadow-sm shadow-violet-500/20'
                    : 'bg-indigo-600 text-white border-indigo-400'
                }`}
              >
                <AvatarFallback className="text-xs font-bold bg-transparent text-white">
                  {isAdmin ? <Headphones className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </AvatarFallback>
              </Avatar>

              <div className={`space-y-1 ${!isAdmin ? 'items-end text-right' : ''}`}>
                <div className={`flex items-center gap-2 ${!isAdmin ? 'justify-end' : ''}`}>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                    {isAdmin ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-violet-500 inline" />
                        Hỗ trợ viên ViChat
                      </>
                    ) : (
                      reply.author?.name || 'Bạn'
                    )}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatDate(reply.createdAt)}
                  </span>
                </div>

                <div
                  className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                    isAdmin
                      ? 'rounded-tl-none bg-gradient-to-br from-violet-50 to-indigo-50/50 dark:from-slate-800/95 dark:to-violet-950/30 border border-violet-200/80 dark:border-violet-900/40 text-slate-800 dark:text-slate-100 text-left'
                      : 'rounded-tr-none bg-indigo-600 text-white border border-indigo-500 text-left'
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

      {/* ── Input Box ── */}
      <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="relative flex items-end gap-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-xl p-1.5 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isClosed || isSending}
            placeholder={
              isClosed
                ? 'Ticket này đã đóng trong vòng 24h và không thể gửi thêm tin nhắn...'
                : 'Nhập tin nhắn phản hồi cho kỹ thuật viên... (Nhấn Enter để gửi, Shift+Enter xuống dòng)'
            }
            rows={2}
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent text-xs resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500 py-1"
          />

          <Button
            size="sm"
            onClick={handleSendReply}
            disabled={!content.trim() || isClosed || isSending}
            className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold gap-1 shrink-0 shadow-sm shadow-indigo-500/20 disabled:opacity-40"
          >
            {isSending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Gửi
              </>
            )}
          </Button>
        </div>

        <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-slate-400">
          <span>
            {isClosed
              ? 'Theo quy định, ticket đóng không được mở lại.'
              : 'Kỹ thuật viên sẽ nhận được tin nhắn và phản hồi realtime.'}
          </span>
          {!isClosed && <span>Enter để gửi</span>}
        </div>
      </div>
    </div>
  );
}

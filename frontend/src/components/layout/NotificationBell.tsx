'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  LifeBuoy,
  MessageSquare,
  Send,
  Sparkles,
  Settings,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  FrontendNotificationService,
  NotificationItem,
} from '@/services/notification.service';
import { getInboxSocket } from '@/lib/socket';
import { playNotificationSound, showDesktopNotification } from '@/lib/sound';
import NotificationSettingsModal from './NotificationSettingsModal';
import toast from 'react-hot-toast';

function formatRelativeTime(dateStr: string): string {
  const diff = Math.max(0, (Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'Vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

interface SocketTicketReplyPayload {
  ticketId: string;
  reply: {
    id?: string;
    content?: string;
  };
}

interface SocketSystemNotifPayload {
  id?: string;
  title?: string;
  content?: string;
  linkUrl?: string | null;
}

interface SocketCustomerMessagePayload {
  id?: string;
  senderType?: string;
  isOutbound?: boolean;
  direction?: 'inbound' | 'outbound';
  content?: string;
  conversationId?: string;
}

interface SocketAiHandoverPayload {
  conversationId: string;
  customerName?: string;
  assignedUserId?: string | null;
  reason?: string;
  customerMessage?: string;
  createdAt?: string;
}

export default function NotificationBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Khởi tạo & nạp danh sách đã đọc từ localStorage
  useEffect(() => {
    try {
      const readStored = localStorage.getItem('read_notifications');
      const readSet = new Set(readStored ? (JSON.parse(readStored) as string[]) : []);

      FrontendNotificationService.getNotifications()
        .then((items) => {
          setNotifications(items);
          const unread = new Set(
            items.filter((i) => !readSet.has(i.id)).map((i) => i.id),
          );
          setUnreadIds(unread);
        })
        .catch((e: unknown) => console.error('Lỗi tải thông báo:', e));
    } catch (e: unknown) {
      console.error(e);
    }
  }, []);

  // ───────────────────────── Realtime Socket Updates & Sound ─────────────────────────
  useEffect(() => {
    const socket = getInboxSocket();

    // 1. Phản hồi ticket mới từ SuperAdmin -> Âm thanh hệ thống
    const handleTicketReply = (data: SocketTicketReplyPayload) => {
      const newNotif: NotificationItem = {
        id: `tck-live-${data.reply.id || Date.now()}`,
        title: 'Phản hồi mới từ SuperAdmin',
        content: data.reply.content || 'Kỹ thuật viên đã trả lời ticket của bạn',
        type: 'ticket',
        linkUrl: `/dashboard/tickets?id=${data.ticketId}`,
        createdAt: new Date().toISOString(),
      };

      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadIds((prev) => new Set([newNotif.id, ...prev]));
      playNotificationSound('system');
      toast.success('Bạn có phản hồi mới cho ticket hỗ trợ!', { icon: '🎫' });
    };

    // 2. Thông báo hệ thống từ SuperAdmin -> Âm thanh hệ thống
    const handleSystemNotif = (data: SocketSystemNotifPayload) => {
      const newNotif: NotificationItem = {
        id: `sys-live-${data.id || Date.now()}`,
        title: data.title || 'Thông báo từ hệ thống ViChat',
        content: data.content || '',
        type: 'system',
        linkUrl: data.linkUrl || null,
        createdAt: new Date().toISOString(),
      };

      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadIds((prev) => new Set([newNotif.id, ...prev]));
      playNotificationSound('system');
      toast(data.title || 'Thông báo hệ thống mới', { icon: '📢' });
    };

    // 3. Tin nhắn mới từ khách hàng -> Âm thanh tin nhắn
    const handleNewCustomerMessage = (data: SocketCustomerMessagePayload) => {
      const isInbound = data.senderType === 'customer' || data.isOutbound === false || data.direction === 'inbound';
      if (isInbound) {
        const newNotif: NotificationItem = {
          id: `msg-live-${data.id || Date.now()}`,
          title: `Tin nhắn mới từ khách hàng`,
          content: data.content || '[Hình ảnh/Tệp đính kèm]',
          type: 'message',
          linkUrl: `/dashboard/inbox?conversationId=${data.conversationId}`,
          createdAt: new Date().toISOString(),
        };

        setNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)]);
        setUnreadIds((prev) => new Set([newNotif.id, ...prev]));
        playNotificationSound('message');
        showDesktopNotification('Tin nhắn mới từ khách hàng', {
          body: data.content || 'Bạn có tin nhắn mới từ khách hàng',
        });
      }
    };

    // 4. Thông báo giao việc mới cho bản thân -> Âm thanh hệ thống
    const handleConversationAssigned = () => {
      playNotificationSound('system');
    };

    // 5. Cảnh báo AI bàn giao hội thoại cho nhân viên hỗ trợ trực tiếp
    const handleAiHandover = (data: SocketAiHandoverPayload) => {
      if (!data?.conversationId) return;
      const customerLabel = data.customerName || 'Khách hàng';
      const reasonText = data.reason || 'AI cần nhân viên hỗ trợ trực tiếp cho khách hàng này.';
      const newNotif: NotificationItem = {
        id: `handover-live-${data.conversationId}-${Date.now()}`,
        title: `AI cần nhân viên hỗ trợ: ${customerLabel}`,
        content: reasonText,
        type: 'handover',
        linkUrl: `/dashboard/inbox?conversationId=${data.conversationId}`,
        createdAt: data.createdAt || new Date().toISOString(),
        meta: {
          conversationId: data.conversationId,
          assignedUserId: data.assignedUserId ?? null,
        },
      };

      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadIds((prev) => new Set([newNotif.id, ...prev]));
      playNotificationSound('system');
      toast(`AI cần nhân viên hỗ trợ khách ${customerLabel}: ${reasonText}`, {
        icon: '🚨',
        duration: 8000,
      });
      showDesktopNotification(`AI bàn giao khách: ${customerLabel}`, {
        body: reasonText,
      });
    };

    socket.on('ticket_reply_notification', handleTicketReply);
    socket.on('system_notification', handleSystemNotif);
    socket.on('new_message', handleNewCustomerMessage);
    socket.on('conversation_assigned', handleConversationAssigned);
    socket.on('ai_handover', handleAiHandover);

    return () => {
      socket.off('ticket_reply_notification', handleTicketReply);
      socket.off('system_notification', handleSystemNotif);
      socket.off('new_message', handleNewCustomerMessage);
      socket.off('conversation_assigned', handleConversationAssigned);
      socket.off('ai_handover', handleAiHandover);
    };
  }, []);

  // Đánh dấu 1 thông báo đã đọc
  const markAsRead = useCallback((id: string) => {
    setUnreadIds((prev) => {
      const updated = new Set(prev);
      updated.delete(id);
      try {
        const readStored = localStorage.getItem('read_notifications');
        const readList = readStored ? (JSON.parse(readStored) as string[]) : [];
        if (!readList.includes(id)) {
          readList.push(id);
          localStorage.setItem('read_notifications', JSON.stringify(readList));
        }
      } catch {
        // ignore storage error
      }
      return updated;
    });
  }, []);

  // Đánh dấu tất cả đã đọc
  const markAllAsRead = async () => {
    try {
      const allIds = notifications.map((n) => n.id);
      localStorage.setItem('read_notifications', JSON.stringify(allIds));
      setUnreadIds(new Set());
      await FrontendNotificationService.markAllAsRead();
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (e: unknown) {
      console.error(e);
    }
  };

  const handleClickNotification = (item: NotificationItem) => {
    markAsRead(item.id);
    setIsOpen(false);
    if (item.linkUrl) {
      router.push(item.linkUrl);
    }
  };

  const unreadCount = unreadIds.size;

  const filteredItems = notifications.filter((item) => {
    if (filter === 'unread') return unreadIds.has(item.id);
    return true;
  });

  const renderIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'ticket':
        return (
          <div className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
            <LifeBuoy className="w-4 h-4" />
          </div>
        );
      case 'message':
        return (
          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
        );
      case 'handover':
        return (
          <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      case 'campaign':
        return (
          <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Send className="w-4 h-4" />
          </div>
        );
      case 'system':
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative h-9 w-9 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          title="Thông báo"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-900 animate-pulse">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[380px] p-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Thông báo
            </h3>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 px-1.5 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                {unreadCount} mới
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Đã đọc tất cả
              </button>
            )}
            <button
              onClick={() => {
                setIsOpen(false);
                setIsSettingsOpen(true);
              }}
              className="p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
              title="Cài đặt thông báo & âm thanh"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800/80 px-3 pt-2 gap-2 text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`pb-2 font-semibold border-b-2 transition-all ${
              filter === 'all'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Tất cả ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`pb-2 font-semibold border-b-2 transition-all ${
              filter === 'unread'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Chưa đọc ({unreadCount})
          </button>
        </div>

        {/* List of Notifications */}
        <ScrollArea className="h-[360px]">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Bell className="w-6 h-6 mx-auto mb-2 opacity-30" />
              {filter === 'unread' ? 'Không có thông báo chưa đọc nào' : 'Bạn chưa có thông báo nào'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredItems.map((item) => {
                const isUnread = unreadIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    onClick={() => handleClickNotification(item)}
                    className={`p-3.5 flex gap-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 relative ${
                      isUnread ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    {renderIcon(item.type)}

                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.content}
                      </p>
                    </div>

                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0 mt-2" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>

    {/* Modal Cài đặt Âm thanh & Thông báo */}
    <NotificationSettingsModal
      open={isSettingsOpen}
      onOpenChange={setIsSettingsOpen}
    />
  </>
  );
}

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Send, Check, Loader2 } from 'lucide-react';
import { ConversationItem, FrontendInboxService, MessageItem } from '@/services/inbox.service';
import toast from 'react-hot-toast';

interface ForwardMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: MessageItem | null;
  conversations: ConversationItem[];
  currentConversationId?: string;
}

export const ForwardMessageModal: React.FC<ForwardMessageModalProps> = ({
  isOpen,
  onClose,
  message,
  conversations,
  currentConversationId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIds([]);
      setSending(false);
    }
  }, [isOpen]);

  const filteredConversations = useMemo(() => {
    return conversations
      .filter((c) => c.id !== currentConversationId)
      .filter((c) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (c.title || '').toLowerCase().includes(q);
      });
  }, [conversations, currentConversationId, searchQuery]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleForward = async () => {
    if (!message || selectedIds.length === 0) return;
    setSending(true);
    try {
      const res = await FrontendInboxService.forwardMessage(message.id, selectedIds);
      toast.success(`Đã chuyển tiếp tới ${res.sentCount} cuộc hội thoại`);
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Chuyển tiếp thất bại');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen || !message) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-[420px] max-h-[80vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Chuyển tiếp tin nhắn
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Preview */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
          <div className="text-[10px] text-slate-400 mb-1 font-bold uppercase tracking-wider">Tin nhắn chuyển tiếp</div>
          <div className="bg-white dark:bg-slate-800 rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 max-h-16 overflow-hidden">
            {message.content || (message.mediaUrl ? '[Hình ảnh/File]' : 'Không có nội dung')}
          </div>
        </div>

        {/* Search */}
        <div className="px-5 py-2 border-b border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm cuộc hội thoại..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-400 text-slate-700 dark:text-slate-200 placeholder-slate-400"
              autoFocus
            />
          </div>
        </div>

        {/* Selected Count */}
        {selectedIds.length > 0 && (
          <div className="px-5 py-1.5 bg-primary-50 dark:bg-primary-950/30 border-b border-primary-100 dark:border-primary-900/30 text-xs text-primary-700 dark:text-primary-300 font-bold">
            Đã chọn {selectedIds.length} cuộc hội thoại
          </div>
        )}

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto max-h-[300px]">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-slate-400 text-xs gap-1">
              <Search className="w-6 h-6 text-slate-300" />
              <span>Không tìm thấy cuộc hội thoại</span>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = selectedIds.includes(conv.id);
              return (
                <button
                  key={conv.id}
                  onClick={() => toggleSelect(conv.id)}
                  className={`w-full flex items-center gap-3 px-5 py-2.5 transition cursor-pointer ${
                    isSelected
                      ? 'bg-primary-50 dark:bg-primary-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {/* Checkbox */}
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
                    isSelected
                      ? 'bg-primary-500 border-primary-500'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}>
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                  </div>

                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 overflow-hidden">
                    {conv.avatarUrl || conv.customer?.avatarUrl ? (
                      <img
                        src={conv.avatarUrl || conv.customer?.avatarUrl || ''}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      (conv.title || 'C').charAt(0).toUpperCase()
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 text-left">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {conv.title || 'Cuộc hội thoại'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {conv.platform} • {conv.lastMessageText || 'Chưa có tin nhắn'}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            Hủy
          </button>
          <button
            onClick={handleForward}
            disabled={sending || selectedIds.length === 0}
            className="px-4 py-2 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Gửi ({selectedIds.length})
          </button>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import { Pin, ChevronDown, ChevronUp, PinOff, MessageSquare } from 'lucide-react';
import { MessageItem } from '@/services/inbox.service';

interface PinnedMessagesBannerProps {
  pinnedMessages: MessageItem[];
  onUnpin: (messageId: string) => void;
  onJumpToMessage?: (messageId: string) => void;
}

export const PinnedMessagesBanner: React.FC<PinnedMessagesBannerProps> = ({
  pinnedMessages,
  onUnpin,
  onJumpToMessage,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!pinnedMessages || pinnedMessages.length === 0) return null;

  const currentMsg = pinnedMessages[0];

  return (
    <div className="bg-amber-50/90 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/50 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 transition select-none shrink-0 z-10">
      <div className="flex items-center justify-between gap-2">
        {/* Left: Pin Icon + Content Preview */}
        <div
          className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer hover:opacity-80 transition"
          onClick={() => onJumpToMessage?.(currentMsg.id)}
          title="Nhấn để cuộn tới tin nhắn này"
        >
          <div className="w-6 h-6 rounded-lg bg-amber-200/70 dark:bg-amber-900/80 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-300">
            <Pin className="w-3.5 h-3.5 fill-amber-500 text-amber-600 dark:text-amber-300" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 font-bold text-[11px] text-amber-800 dark:text-amber-300">
              <span>Tin nhắn đã ghim</span>
              {pinnedMessages.length > 1 && (
                <span className="bg-amber-200 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 text-[9px] px-1.5 py-0.2 rounded-full font-extrabold">
                  +{pinnedMessages.length - 1}
                </span>
              )}
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-300/80 truncate font-normal">
              {currentMsg.senderName ? `${currentMsg.senderName}: ` : ''}
              {currentMsg.content || (currentMsg.mediaUrl ? '[Hình ảnh/File]' : 'Tin nhắn')}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUnpin(currentMsg.id);
            }}
            className="px-2 py-1 rounded-lg text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition cursor-pointer flex items-center gap-1"
            title="Bỏ ghim tin nhắn này"
          >
            <PinOff className="w-3 h-3" />
            <span className="hidden sm:inline">Bỏ ghim</span>
          </button>

          {pinnedMessages.length > 1 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition cursor-pointer"
              title={isExpanded ? 'Thu gọn' : 'Xem tất cả tin nhắn ghim'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Expanded List for multiple pinned messages */}
      {isExpanded && pinnedMessages.length > 1 && (
        <div className="mt-2 pt-2 border-t border-amber-200/60 dark:border-amber-900/40 space-y-1.5 max-h-40 overflow-y-auto">
          {pinnedMessages.slice(1).map((msg) => (
            <div
              key={msg.id}
              className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-amber-100/60 dark:hover:bg-amber-900/50 transition cursor-pointer"
              onClick={() => onJumpToMessage?.(msg.id)}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <MessageSquare className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-[11px] text-amber-800 dark:text-amber-200 truncate">
                  {msg.senderName ? `${msg.senderName}: ` : ''}
                  {msg.content || (msg.mediaUrl ? '[Hình ảnh/File]' : 'Tin nhắn')}
                </span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUnpin(msg.id);
                }}
                className="text-[10px] text-amber-700 hover:text-red-600 dark:text-amber-400 dark:hover:text-red-400 font-bold px-1.5 py-0.5 rounded transition cursor-pointer"
                title="Bỏ ghim"
              >
                Bỏ ghim
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

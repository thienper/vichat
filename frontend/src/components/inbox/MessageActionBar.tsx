'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Reply, Forward, MoreHorizontal, Pin, PinOff, RotateCcw, Trash2, Smile } from 'lucide-react';

interface MessageActionBarProps {
  messageId: string;
  direction: 'inbound' | 'outbound';
  isPinned?: boolean;
  isRevoked?: boolean;
  /**
   * BR-04: thu hồi / xóa tin nhắn là thao tác nhạy cảm (xóa dấu vết giao tiếp với khách).
   * BE chỉ cho phép OrgAdmin/Manager; FE ẩn luôn nút cho Staff để tránh bấm phải 403.
   */
  canDeleteMessage?: boolean;
  onReply: () => void;
  onForward: () => void;
  onPin: () => void;
  onRevoke: () => void;
  onDelete: () => void;
  onReact: (emoji: string) => void;
}

const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '😡'];

export const MessageActionBar: React.FC<MessageActionBarProps> = ({
  direction,
  isPinned,
  isRevoked,
  canDeleteMessage = false,
  onReply,
  onForward,
  onPin,
  onRevoke,
  onDelete,
  onReact,
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showReactPicker, setShowReactPicker] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const reactRef = useRef<HTMLDivElement>(null);

  // Click outside to close
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setShowMoreMenu(false);
      if (reactRef.current && !reactRef.current.contains(e.target as Node)) setShowReactPicker(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (isRevoked) return null;

  const isOutbound = direction === 'outbound';

  return (
    <div
      className={`absolute ${isOutbound ? 'right-full mr-1' : 'left-full ml-1'} top-1/2 -translate-y-1/2 flex items-center gap-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg px-1 py-0.5 z-20 opacity-0 group-hover/message:opacity-100 transition-opacity duration-150 pointer-events-none group-hover/message:pointer-events-auto`}
    >
      {/* React */}
      <div className="relative" ref={reactRef}>
        <button
          onClick={() => { setShowReactPicker(!showReactPicker); setShowMoreMenu(false); }}
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-amber-500 transition cursor-pointer"
          title="Thả cảm xúc"
        >
          <Smile className="w-3.5 h-3.5" />
        </button>
        {showReactPicker && (
          <div className={`absolute bottom-full mb-1 ${isOutbound ? 'right-0' : 'left-0'} flex items-center gap-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl px-1.5 py-1 z-30 animate-in fade-in zoom-in-95 duration-100`}>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => { onReact(emoji); setShowReactPicker(false); }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-base hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer hover:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Reply */}
      <button
        onClick={onReply}
        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-primary-500 transition cursor-pointer"
        title="Trả lời"
      >
        <Reply className="w-3.5 h-3.5" />
      </button>

      {/* Forward */}
      <button
        onClick={onForward}
        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-blue-500 transition cursor-pointer"
        title="Chuyển tiếp"
      >
        <Forward className="w-3.5 h-3.5" />
      </button>

      {/* More (...) */}
      <div className="relative" ref={moreRef}>
        <button
          onClick={() => { setShowMoreMenu(!showMoreMenu); setShowReactPicker(false); }}
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 transition cursor-pointer"
          title="Thêm tùy chọn"
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
        </button>
        {showMoreMenu && (
          <div className={`absolute bottom-full mb-1 ${isOutbound ? 'right-0' : 'left-0'} bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 min-w-[140px] z-30 animate-in fade-in zoom-in-95 duration-100`}>
            <button
              onClick={() => { onPin(); setShowMoreMenu(false); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isPinned ? <PinOff className="w-3.5 h-3.5 text-amber-500" /> : <Pin className="w-3.5 h-3.5 text-amber-500" />}
              {isPinned ? 'Bỏ ghim' : 'Ghim tin nhắn'}
            </button>
            {isOutbound && canDeleteMessage && (
              <button
                onClick={() => { onRevoke(); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-orange-500" />
                Thu hồi
              </button>
            )}
            {canDeleteMessage && (
              <button
                onClick={() => { onDelete(); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa tin nhắn
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

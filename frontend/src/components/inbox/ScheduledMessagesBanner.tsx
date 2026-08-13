'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Pencil,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ScheduledMessageItem } from '@/services/scheduled-message.service';

interface ScheduledMessagesBannerProps {
  scheduledMessages: ScheduledMessageItem[];
  onEdit: (item: ScheduledMessageItem) => void;
  onDelete: (id: string) => void;
  onAddNew: () => void;
  disabled?: boolean;
}

const repeatShortLabels: Record<string, string> = {
  ONCE: '1 lần',
  DAILY: 'Hằng ngày',
  WEEKLY: 'Hằng tuần',
  MONTHLY: 'Hằng tháng',
};

export const ScheduledMessagesBanner: React.FC<ScheduledMessagesBannerProps> = ({
  scheduledMessages,
  onEdit,
  onDelete,
  onAddNew,
  disabled = false,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!scheduledMessages || scheduledMessages.length === 0) {
    return null;
  }

  const primaryItem = scheduledMessages[0];

  const formatScheduledTime = (dateStr: string) => {
    try {
      const dt = new Date(dateStr);
      const hours = String(dt.getHours()).padStart(2, '0');
      const minutes = String(dt.getMinutes()).padStart(2, '0');
      const day = String(dt.getDate()).padStart(2, '0');
      const month = String(dt.getMonth() + 1).padStart(2, '0');
      return `${hours}:${minutes} ${day}/${month}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="relative shrink-0 border-b border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-850/90 text-xs px-3.5 py-1.5 flex items-center justify-between gap-3 min-w-0 transition-all select-none">
      {/* Left side — Icon + Title + Single-Line Content Preview (Zalo Style) */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="w-5 h-5 rounded-md bg-primary-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
          <Clock className="w-3 h-3" />
        </div>

        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-extrabold text-slate-800 dark:text-slate-200 shrink-0">
            Tin nhắn hẹn giờ
          </span>
          <span className="text-slate-400 dark:text-slate-500 shrink-0">•</span>

          <span className="font-mono text-[11px] font-bold text-primary-600 dark:text-primary-400 shrink-0">
            {formatScheduledTime(primaryItem.scheduledAt)}
            <span className="ml-1 px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-750 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
              {repeatShortLabels[primaryItem.repeatType] || '1 lần'}
            </span>
          </span>

          <span className="text-slate-400 dark:text-slate-500 shrink-0">:</span>

          <span className="text-slate-700 dark:text-slate-300 font-medium truncate italic">
            {primaryItem.text || (primaryItem.mediaUrl ? '[Hình ảnh đính kèm]' : 'Không có nội dung')}
          </span>
        </div>
      </div>

      {/* Right side — Compact Action Buttons & Multiple items dropdown */}
      <div className="flex items-center gap-1.5 shrink-0" ref={popoverRef}>
        {/* If multiple items exist: Show dropdown pill like Zalo "+X ghim" */}
        {scheduledMessages.length > 1 ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-2xs"
            >
              <span>+{scheduledMessages.length - 1} tin nữa</span>
              {dropdownOpen ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
            </button>

            {/* Dropdown List of All Scheduled Messages */}
            {dropdownOpen && (
              <div className="absolute right-0 top-8 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-2">
                <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-1 pb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span>Tất cả tin nhắn hẹn giờ ({scheduledMessages.length}/3)</span>
                  {scheduledMessages.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        onAddNew();
                      }}
                      className="text-primary-600 dark:text-primary-400 font-bold flex items-center gap-0.5 hover:underline cursor-pointer normal-case text-xs"
                    >
                      <Plus className="w-3 h-3" /> Thêm mới
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {scheduledMessages.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-750 flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                          <Calendar className="w-3 h-3 text-primary-500 shrink-0" />
                          <span>{formatScheduledTime(item.scheduledAt)}</span>
                          <span className="px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-[10px] text-slate-600 dark:text-slate-300 font-sans">
                            {repeatShortLabels[item.repeatType] || '1 lần'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-tight">
                          {item.text || (item.mediaUrl ? '[Hình ảnh đính kèm]' : '')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            onEdit(item);
                          }}
                          disabled={disabled}
                          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-primary-600 transition cursor-pointer"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            onDelete(item.id);
                          }}
                          disabled={disabled}
                          className="p-1 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/60 text-slate-400 hover:text-red-600 transition cursor-pointer"
                          title="Hủy tin nhắn hẹn giờ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Single item actions */
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(primaryItem)}
              disabled={disabled}
              className="px-2 py-0.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
              title="Chỉnh sửa"
            >
              <Pencil className="w-3 h-3 text-slate-500" /> Sửa
            </button>
            <button
              type="button"
              onClick={() => onDelete(primaryItem.id)}
              disabled={disabled}
              className="px-2 py-0.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
              title="Hủy tin nhắn hẹn giờ"
            >
              <Trash2 className="w-3 h-3" /> Hủy
            </button>
          </div>
        )}

        {/* Add new button if < 3 items */}
        {scheduledMessages.length < 3 && (
          <button
            type="button"
            onClick={onAddNew}
            disabled={disabled}
            className="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950 border border-slate-200 dark:border-slate-700 text-primary-600 dark:text-primary-400 flex items-center justify-center transition cursor-pointer disabled:opacity-50 shadow-2xs"
            title="Thêm tin nhắn hẹn giờ mới"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

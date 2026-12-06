'use client';

import React from 'react';
import { Sparkles, Play, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { HelpTip } from './types';
import type { AutoKbLastRun } from '@/services/ai.service';

interface AutoKbCardProps {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  cronHour: string;
  setCronHour: (v: string) => void;
  costCap: number;
  setCostCap: (v: number) => void;
  minMessages: number;
  setMinMessages: (v: number) => void;
  lookbackHours: number;
  setLookbackHours: (v: number) => void;
  running: boolean;
  lastRun: AutoKbLastRun | null;
  onRunNow: () => void;
}

export function AutoKbCard(p: AutoKbCardProps) {
  const inputCls =
    'w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-hidden focus:border-violet-400';
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
          <h3 className="text-sm font-bold text-slate-900">Tự học từ hội thoại (Auto-KB)</h3>
          <HelpTip text="Mỗi ngày vào giờ đã chọn, AI quét các hội thoại gần đây, rút ra câu hỏi - đáp án hữu ích (không chứa thông tin cá nhân) và thêm vào kho tri thức. Nhớ bấm Lưu cài đặt." />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={p.onRunNow}
            disabled={p.running}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {p.running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Chạy thử ngay
          </button>
          <Switch checked={p.enabled} onCheckedChange={p.setEnabled} />
        </div>
      </div>

      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 ${p.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
        <label className="space-y-1">
          <span className="text-xs font-semibold text-slate-500">Giờ chạy mỗi ngày</span>
          <input
            type="time"
            value={p.cronHour}
            onChange={(e) => p.setCronHour(e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-semibold text-slate-500">Trần chi phí/ngày (USD)</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={p.costCap}
            onChange={(e) => p.setCostCap(Number(e.target.value))}
            className={inputCls}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-semibold text-slate-500">Tối thiểu tin/hội thoại</span>
          <input
            type="number"
            min={2}
            value={p.minMessages}
            onChange={(e) => p.setMinMessages(Number(e.target.value))}
            className={inputCls}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-semibold text-slate-500">Quét lại trong (giờ)</span>
          <input
            type="number"
            min={1}
            max={168}
            value={p.lookbackHours}
            onChange={(e) => p.setLookbackHours(Number(e.target.value))}
            className={inputCls}
          />
        </label>
      </div>

      <div className="text-xs text-slate-500 border-t border-slate-100 pt-3 space-y-1">
        {p.lastRun ? (
          <>
            <div>
              Lần chạy gần nhất: {new Date(p.lastRun.finishedAt).toLocaleString('vi-VN')} (
              {p.lastRun.trigger === 'cron' ? 'theo lịch' : 'chạy tay'}) — quét {p.lastRun.conversationsUsed} hội thoại,
              thêm {p.lastRun.faqsSaved} mục, chi phí ${p.lastRun.costUsd} (hôm nay ${p.lastRun.dayCostUsd}).
            </div>
            {p.lastRun.skippedReason && <div className="text-amber-600">{p.lastRun.skippedReason}</div>}
            {p.lastRun.error && <div className="text-red-600">Lỗi: {p.lastRun.error}</div>}
          </>
        ) : (
          <div>Chưa có lần chạy nào.</div>
        )}
        <div>
          Tri thức tự học được tạo ở trạng thái <b>tắt</b> — hãy xem lại trong danh sách tài liệu bên dưới rồi bật nếu đúng.
        </div>
      </div>
    </section>
  );
}

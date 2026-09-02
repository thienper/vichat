'use client';

import React, { useMemo } from 'react';
import {
  Calendar,
  Clock,
  Zap,
  Sparkles,
  CalendarDays,
  Timer,
  CheckCircle2,
  AlertCircle,
  Clock3,
  Infinity as InfinityIcon,
  RotateCcw,
  Sun,
  Moon,
  Briefcase,
  Flame,
} from 'lucide-react';

export interface BannerSchedulePickerProps {
  startDate: string; // ISO or YYYY-MM-DDTHH:mm
  endDate: string; // ISO or YYYY-MM-DDTHH:mm
  displayTimeRange: string; // e.g. "08:00-22:00" or "00:00-23:59" or empty
  daysOfWeek: number[]; // [0, 1, 2, 3, 4, 5, 6]
  onChangeStartDate: (val: string) => void;
  onChangeEndDate: (val: string) => void;
  onChangeDisplayTimeRange: (val: string) => void;
  onChangeDaysOfWeek: (val: number[]) => void;
}

const dayNames = [
  { id: 1, label: 'Thứ 2', short: 'T2' },
  { id: 2, label: 'Thứ 3', short: 'T3' },
  { id: 3, label: 'Thứ 4', short: 'T4' },
  { id: 4, label: 'Thứ 5', short: 'T5' },
  { id: 5, label: 'Thứ 6', short: 'T6' },
  { id: 6, label: 'Thứ 7', short: 'T7' },
  { id: 0, label: 'Chủ Nhật', short: 'CN' },
];

const timeSlotPresets = [
  { label: 'Cả ngày (24/24)', range: '00:00-23:59', icon: Sun, desc: 'Hiển thị liên tục không ngắt quãng' },
  { label: 'Giờ hành chính', range: '08:00-17:30', icon: Briefcase, desc: '08:00 sáng đến 17:30 chiều' },
  { label: 'Giờ vàng buổi trưa', range: '11:30-13:30', icon: Clock, desc: '11:30 trưa đến 13:30 chiều' },
  { label: 'Giờ vàng buổi tối', range: '19:00-23:00', icon: Moon, desc: '19:00 tối đến 23:00 khuya' },
  { label: 'Flash Sale tối', range: '20:00-23:59', icon: Flame, desc: '20:00 tối đến hết ngày' },
  { label: 'Khung giờ đêm', range: '22:00-06:00', icon: Zap, desc: '22:00 đêm đến 06:00 sáng hôm sau' },
];

function formatToInputDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export default function BannerSchedulePicker({
  startDate,
  endDate,
  displayTimeRange,
  daysOfWeek = [0, 1, 2, 3, 4, 5, 6],
  onChangeStartDate,
  onChangeEndDate,
  onChangeDisplayTimeRange,
  onChangeDaysOfWeek,
}: BannerSchedulePickerProps) {
  // ── Parse Date Range Mode ──
  const isIndefinite = !startDate && !endDate;

  // ── Parse Time Range Mode ──
  const parsedTime = useMemo(() => {
    if (!displayTimeRange || displayTimeRange.trim() === '') {
      return { start: '00:00', end: '23:59', isAllDay: true };
    }
    const parts = displayTimeRange.split('-');
    let start = parts[0]?.trim() || '00:00';
    let end = parts[1]?.trim() || '23:59';
    if (end === '00:00' || end === '24:00') end = '23:59';
    const isAllDay = (start === '00:00' || start === '0:00') && (end === '23:59' || end === '24:00' || end === '00:00');
    return { start, end, isAllDay };
  }, [displayTimeRange]);

  // ── Calculate Real-time Campaign Status ──
  const statusInfo = useMemo(() => {
    const now = new Date();
    if (isIndefinite) {
      return { status: 'always_on', label: 'Vô thời hạn (Luôn hoạt động)', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' };
    }
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    if (start && now < start) {
      return { status: 'scheduled', label: 'Sắp diễn ra (Chưa tới giờ bắt đầu)', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' };
    }
    if (end && now > end) {
      return { status: 'expired', label: 'Đã hết hạn hiển thị', color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800' };
    }
    return { status: 'active', label: 'Đang trong thời gian hiển thị', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' };
  }, [startDate, endDate, isIndefinite]);

  // ── Check if currently in time slot right now ──
  const isTimeSlotActiveNow = useMemo(() => {
    const now = new Date();
    const currentHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const { start, end } = parsedTime;
    if (start <= end) {
      return currentHourMin >= start && currentHourMin <= end;
    }
    return currentHourMin >= start || currentHourMin <= end;
  }, [parsedTime]);

  // ── Handlers for Date Presets ──
  const handleApplyDatePreset = (presetType: 'today' | '3days' | '7days' | '14days' | 'end_month' | 'indefinite') => {
    if (presetType === 'indefinite') {
      onChangeStartDate('');
      onChangeEndDate('');
      return;
    }

    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

    let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (presetType === 'today') {
      // today only
    } else if (presetType === '3days') {
      end.setDate(end.getDate() + 2);
    } else if (presetType === '7days') {
      end.setDate(end.getDate() + 6);
    } else if (presetType === '14days') {
      end.setDate(end.getDate() + 13);
    } else if (presetType === 'end_month') {
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    onChangeStartDate(formatToInputDateTime(start));
    onChangeEndDate(formatToInputDateTime(end));
  };

  // ── Handlers for Time Changes ──
  const handleTimeStartChange = (newStart: string) => {
    const end = parsedTime.end || '23:59';
    onChangeDisplayTimeRange(`${newStart}-${end}`);
  };

  const handleTimeEndChange = (newEnd: string) => {
    const start = parsedTime.start || '00:00';
    const normEnd = newEnd === '00:00' ? '23:59' : newEnd;
    onChangeDisplayTimeRange(`${start}-${normEnd}`);
  };

  const handleToggleDay = (dayId: number) => {
    if (daysOfWeek.includes(dayId)) {
      if (daysOfWeek.length <= 1) return; // Giữ ít nhất 1 ngày
      onChangeDaysOfWeek(daysOfWeek.filter((d) => d !== dayId));
    } else {
      onChangeDaysOfWeek([...daysOfWeek, dayId].sort((a, b) => a - b));
    }
  };

  const handleSetDaysMode = (mode: 'all' | 'weekdays' | 'weekends') => {
    if (mode === 'all') onChangeDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
    if (mode === 'weekdays') onChangeDaysOfWeek([1, 2, 3, 4, 5]);
    if (mode === 'weekends') onChangeDaysOfWeek([0, 6]);
  };

  // ── Calculate 24-hour bar segments ──
  const currentHour = new Date().getHours();
  const currentMinute = new Date().getMinutes();
  const currentFraction = (currentHour + currentMinute / 60) / 24;

  const startHourFloat = useMemo(() => {
    const [h, m] = parsedTime.start.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  }, [parsedTime.start]);

  const endHourFloat = useMemo(() => {
    const [h, m] = parsedTime.end.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  }, [parsedTime.end]);

  return (
    <div className="space-y-6">
      {/* ── CARD 1: LỊCH TRÌNH THEO NGÀY (CAMPAIGN DATE RANGE) ── */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-100 dark:border-purple-900/50 text-purple-600 dark:text-purple-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                1. Lịch Trình Chiến Dịch (Date Range)
              </strong>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Chỉ định ngày bắt đầu và kết thúc áp dụng banner
              </span>
            </div>
          </div>

          {/* Status Badge */}
          <div className={`px-3 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 shadow-xs ${statusInfo.color}`}>
            {statusInfo.status === 'active' || statusInfo.status === 'always_on' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" />
            )}
            <span>{statusInfo.label}</span>
          </div>
        </div>

        {/* Date Mode Selector Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleApplyDatePreset('indefinite')}
            className={`p-3.5 rounded-xl border-2 text-left transition flex items-center justify-between cursor-pointer ${
              isIndefinite
                ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/40 dark:bg-slate-800/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <InfinityIcon className={`w-4 h-4 ${isIndefinite ? 'text-purple-600' : 'text-slate-400'}`} />
              <div>
                <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                  Hiển Thị Vô Thời Hạn
                </strong>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Banner luôn hoạt động cho đến khi tắt thủ công
                </span>
              </div>
            </div>
            {isIndefinite && <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isIndefinite) handleApplyDatePreset('7days');
            }}
            className={`p-3.5 rounded-xl border-2 text-left transition flex items-center justify-between cursor-pointer ${
              !isIndefinite
                ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/40 dark:bg-slate-800/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CalendarDays className={`w-4 h-4 ${!isIndefinite ? 'text-purple-600' : 'text-slate-400'}`} />
              <div>
                <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                  Chọn Khoảng Ngày Cụ Thể
                </strong>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Đặt lịch trình theo ngày bắt đầu & kết thúc
                </span>
              </div>
            </div>
            {!isIndefinite && <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />}
          </button>
        </div>

        {/* Date Presets Quick Action Bar */}
        {!isIndefinite && (
          <div className="space-y-3 pt-1 animate-in fade-in duration-150">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                Lên lịch nhanh:
              </span>
              {[
                { id: 'today', label: 'Hôm nay' },
                { id: '3days', label: '3 Ngày' },
                { id: '7days', label: '7 Ngày (1 Tuần)' },
                { id: '14days', label: '14 Ngày' },
                { id: 'end_month', label: 'Hết tháng này' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyDatePreset(p.id as any)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-purple-100 hover:text-purple-700 dark:hover:bg-purple-950/60 dark:hover:text-purple-300 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Date Time Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  Bắt Đầu Từ Ngày & Giờ (Start Date)
                </label>
                <input
                  type="datetime-local"
                  value={startDate ? startDate.substring(0, 16) : ''}
                  onChange={(e) => onChangeStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  Kết Thúc Lúc Ngày & Giờ (End Date)
                </label>
                <input
                  type="datetime-local"
                  value={endDate ? endDate.substring(0, 16) : ''}
                  onChange={(e) => onChangeEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── CARD 2: KHUNG GIỜ VÀNG TRONG NGÀY (DAILY TIME SLOTS) ── */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-100 dark:border-amber-900/50 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                2. Khung Giờ Vàng Trong Ngày (Daily Active Hours)
              </strong>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Quy định giờ xuất hiện mỗi ngày (tự động ẩn ngoài khung giờ này)
              </span>
            </div>
          </div>

          <div
            className={`px-3 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 shadow-xs ${
              isTimeSlotActiveNow
                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                : 'text-slate-500 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Clock3 className="w-3.5 h-3.5" />
            <span>{isTimeSlotActiveNow ? 'Đang trong khung giờ vàng' : 'Ngoài khung giờ vàng'}</span>
          </div>
        </div>

        {/* Time Presets Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {timeSlotPresets.map((preset) => {
            const isSelected = displayTimeRange === preset.range || (preset.range === '00:00-23:59' && parsedTime.isAllDay);
            const Icon = preset.icon;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeDisplayTimeRange(preset.range)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/40 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-purple-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                    {preset.range}
                  </span>
                </div>
                <div className="mt-2">
                  <strong className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                    {preset.label}
                  </strong>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {preset.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Time Selector Dropdowns */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-purple-600" />
              Tùy Chỉnh Giờ Bắt Đầu & Kết Thúc:
            </span>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500 font-medium">Từ:</span>
                <input
                  type="time"
                  value={parsedTime.start}
                  onChange={(e) => handleTimeStartChange(e.target.value)}
                  className="text-xs font-mono font-bold text-slate-900 dark:text-white bg-transparent outline-none cursor-pointer"
                />
              </div>

              <span className="text-slate-400 text-xs">→</span>

              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500 font-medium">Đến:</span>
                <input
                  type="time"
                  value={parsedTime.end === '23:59' ? '23:59' : parsedTime.end}
                  onChange={(e) => handleTimeEndChange(e.target.value)}
                  className="text-xs font-mono font-bold text-slate-900 dark:text-white bg-transparent outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Visual 24H Timeline Bar */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>

            {/* 24h Progress Bar Track */}
            <div className="relative h-6 bg-slate-200 dark:bg-slate-700 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 flex">
              {/* If intraday range */}
              {startHourFloat <= endHourFloat ? (
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300 shadow-inner flex items-center justify-center text-[10px] font-bold text-white tracking-wider"
                  style={{
                    marginLeft: `${(startHourFloat / 24) * 100}%`,
                    width: `${Math.max(((endHourFloat - startHourFloat) / 24) * 100, 2)}%`,
                  }}
                >
                  <span className="truncate px-1">
                    {parsedTime.start} - {parsedTime.end}
                  </span>
                </div>
              ) : (
                /* Cross-midnight range */
                <>
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300 flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ width: `${(endHourFloat / 24) * 100}%` }}
                  >
                    00:00-{parsedTime.end}
                  </div>
                  <div className="flex-1" />
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300 flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ width: `${((24 - startHourFloat) / 24) * 100}%` }}
                  >
                    {parsedTime.start}-24:00
                  </div>
                </>
              )}

              {/* Current Time Indicator needle */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-amber-400 shadow-md shadow-amber-400/50 z-20"
                style={{ left: `${currentFraction * 100}%` }}
                title={`Hiện tại: ${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-600 inline-block" /> Vùng hiển thị banner
              </span>
              <span className="flex items-center gap-1 font-mono">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block animate-pulse" /> Kim giờ hiện tại ({String(currentHour).padStart(2, '0')}:{String(currentMinute).padStart(2, '0')})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── CARD 3: LẶP LẠI THEO NGÀY TRONG TUẦN (DAYS OF WEEK) ── */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                3. Ngày Trong Tuần Áp Dụng (Days of Week)
              </strong>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Chọn các ngày trong tuần mà banner được phép xuất hiện
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'weekdays', label: 'T2 - T6' },
              { id: 'weekends', label: 'T7 & CN' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSetDaysMode(m.id as any)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 text-slate-700 dark:text-slate-300 transition cursor-pointer"
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7 Days Pills */}
        <div className="grid grid-cols-7 gap-2">
          {dayNames.map((d) => {
            const isSelected = daysOfWeek.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => handleToggleDay(d.id)}
                className={`py-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  isSelected
                    ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="text-xs font-bold">{d.short}</span>
                <span className={`text-[9px] ${isSelected ? 'text-purple-200' : 'text-slate-400'}`}>
                  {d.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── CARD 4: TÓM TẮT LỊCH TRÌNH TRỰC QUAN (SCHEDULE SUMMARY) ── */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-blue-500/10 border border-purple-200/60 dark:border-purple-900/40 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-purple-600 text-white shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="space-y-1 text-xs text-slate-800 dark:text-slate-200">
          <strong className="block font-bold text-slate-900 dark:text-white">
            Tóm Tắt Lịch Trình Banner:
          </strong>
          <p className="leading-relaxed">
            • <strong>Thời gian:</strong>{' '}
            {isIndefinite
              ? 'Vô thời hạn (Luôn hoạt động)'
              : `Từ ${startDate ? new Date(startDate).toLocaleString('vi-VN') : 'Bắt đầu'} đến ${endDate ? new Date(endDate).toLocaleString('vi-VN') : 'Vô thời hạn'}`}
          </p>
          <p className="leading-relaxed">
            • <strong>Khung giờ:</strong>{' '}
            {parsedTime.isAllDay
              ? 'Cả ngày (00:00 - 23:59)'
              : `Từ ${parsedTime.start} đến ${parsedTime.end} mỗi ngày`}
          </p>
          <p className="leading-relaxed">
            • <strong>Các ngày:</strong>{' '}
            {daysOfWeek.length === 7
              ? 'Tất cả các ngày trong tuần'
              : daysOfWeek
                  .map((id) => dayNames.find((n) => n.id === id)?.short)
                  .filter(Boolean)
                  .join(', ')}
          </p>
        </div>
      </div>
    </div>
  );
}

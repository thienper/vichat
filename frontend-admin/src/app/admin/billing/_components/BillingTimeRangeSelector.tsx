'use client';

import { Calendar, Filter } from 'lucide-react';

export type StatsPeriod =
  | 'all'
  | 'today'
  | 'yesterday'
  | '7_days'
  | '30_days'
  | 'this_month'
  | 'last_month'
  | 'custom';

interface PeriodOption {
  value: StatsPeriod;
  label: string;
}

const PERIOD_OPTIONS: PeriodOption[] = [
  { value: 'all', label: 'Toàn thời gian' },
  { value: '30_days', label: '30 ngày qua' },
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
  { value: '7_days', label: '7 ngày qua' },
  { value: 'today', label: 'Hôm nay' },
  { value: 'custom', label: 'Tùy chọn' },
];

interface BillingTimeRangeSelectorProps {
  period: string;
  onPeriodChange: (period: StatsPeriod) => void;
  fromDate: string;
  toDate: string;
  onFromDateChange: (date: string) => void;
  onToDateChange: (date: string) => void;
  loading?: boolean;
}

export function BillingTimeRangeSelector({
  period,
  onPeriodChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  loading = false,
}: BillingTimeRangeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400">
          <Calendar className="w-4 h-4" />
        </div>
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Thời gian doanh thu:
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {PERIOD_OPTIONS.map((opt) => {
          const isActive = period === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={loading}
              onClick={() => onPeriodChange(opt.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all ${
                isActive
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/20'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
              } disabled:opacity-50`}
            >
              {opt.label}
            </button>
          );
        })}

        {period === 'custom' && (
          <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-slate-200 dark:border-slate-700">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              disabled={loading}
              className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
              placeholder="Từ ngày"
            />
            <span className="text-xs text-slate-400">-</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              disabled={loading}
              className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
              placeholder="Đến ngày"
            />
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type StatAccent = 'violet' | 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';

const ACCENT_BG: Record<StatAccent, string> = {
  violet: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400',
  blue: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
  slate: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
};

const ACCENT_TEXT: Record<StatAccent, string> = {
  violet: 'text-violet-600 dark:text-violet-400',
  blue: 'text-blue-600 dark:text-blue-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  slate: 'text-slate-600 dark:text-slate-300',
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  accent?: StatAccent;
  /** Văn bản phụ nhỏ bên cạnh value (vd. "5 đơn" hoặc "+12% MoM"). */
  subLabel?: ReactNode;
  /** Dòng footnote nhỏ dưới cùng, màu nhạt. */
  footnote?: ReactNode;
  /** Loading skeleton. */
  loading?: boolean;
}

/**
 * Thẻ KPI dùng chung cho dashboard + billing.
 * Trước đây mỗi card tự viết riêng trong admin/page.tsx (4 lần) — đã được trích
 * ra đây để dùng lại cho /admin/billing.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'violet',
  subLabel,
  footnote,
  loading,
}: StatCardProps) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span>
        <div className={`p-2 rounded-xl ${ACCENT_BG[accent]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-baseline justify-between">
        {loading ? (
          <div className="h-7 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ) : (
          <div className="text-2xl font-black text-slate-900 dark:text-white truncate">
            {value}
          </div>
        )}
        {subLabel && (
          <span className={`text-xs font-bold ${ACCENT_TEXT[accent]}`}>{subLabel}</span>
        )}
      </div>
      {footnote && <p className="text-[11px] text-slate-400">{footnote}</p>}
    </div>
  );
}

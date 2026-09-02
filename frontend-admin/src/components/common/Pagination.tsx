'use client';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
  /** Danh từ đếm được, vd. "tài khoản", "doanh nghiệp". */
  label?: string;
}

/** Thanh phân trang dùng chung cho các bảng danh sách trong admin. */
export function Pagination({ page, totalPages, total, onChange, label = 'bản ghi' }: PaginationProps) {
  if (total === 0) return null;

  return (
    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
      <span className="text-slate-500">
        Hiển thị trang <strong>{page}</strong> / <strong>{totalPages}</strong> (Tổng {total} {label})
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
        >
          Trang trước
        </button>
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
        >
          Trang sau
        </button>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { Shield, Loader2, RefreshCw } from 'lucide-react';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { formatDate } from '@/lib/utils';

interface AuditLog {
  id: string;
  adminId: string;
  adminEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const { items: logs, loading, page, totalPages, total, setPage, refresh } =
    usePaginatedList<AuditLog>('/admin/audit-logs', {
      pageSize: 50,
      errorMessage: 'Lỗi tải nhật ký thao tác',
    });

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* ── Header ── */}
      <AdminPageHeader
        icon={Shield}
        title="Nhật Ký Thao Tác SuperAdmin (Audit Trail)"
        subtitle="Ghi lại toàn bộ các hành động thay đổi cấu hình, tạo banner, gửi email và phân quyền của đội ngũ quản trị."
        badge={`${total} Lượt thao tác`}
        badgeVariant="purple"
      >
        <button
          onClick={() => refresh()}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm flex items-center gap-2 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-600' : ''}`} />
          Làm mới
        </button>
      </AdminPageHeader>

      {/* ── Table ── */}
      <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
            Đang tải nhật ký...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            Chưa có nhật ký thao tác nào
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Hành động</th>
                  <th className="py-3.5 px-6">Quản trị viên</th>
                  <th className="py-3.5 px-6">Đối tượng</th>
                  <th className="py-3.5 px-6">IP Address</th>
                  <th className="py-3.5 px-6 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-4 px-6">
                      <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-4 px-6 font-medium text-slate-800 dark:text-slate-200">
                      {log.adminEmail || log.adminId}
                    </td>

                    <td className="py-4 px-6">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                        {log.entityType}
                      </span>
                      {log.entityId && (
                        <span className="text-[11px] text-slate-400 font-mono ml-2">
                          #{log.entityId.slice(0, 8)}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 font-mono text-slate-400">
                      {log.ipAddress || '127.0.0.1'}
                    </td>

                    <td className="py-4 px-6 text-right text-slate-500 dark:text-slate-400">
                      {formatDate(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          onChange={setPage}
          label="lượt thao tác"
        />
      </div>
    </div>
  );
}

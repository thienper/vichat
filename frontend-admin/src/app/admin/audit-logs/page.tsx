'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Search, Loader2 } from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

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
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoading(true);
        const res = await AdminApiService.get<{ items: AuditLog[] }>('/admin/audit-logs');
        setLogs(res.items || []);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Lỗi tải nhật ký thao tác');
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Shield className="w-5 h-5 text-violet-600" />
          Nhật Ký Thao Tác SuperAdmin (Audit Trail)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ghi lại toàn bộ các hành động thay đổi cấu hình, tạo banner, gửi email và phân quyền của đội ngũ quản trị.
        </p>
      </div>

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
      </div>
    </div>
  );
}

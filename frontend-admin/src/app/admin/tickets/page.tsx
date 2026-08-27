'use client';

import React, { useEffect, useState } from 'react';
import { LifeBuoy, Search, MessageSquare, CheckCircle, Clock, Loader2 } from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface SupportTicket {
  id: string;
  tenantId: string;
  tenantName?: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  _count: { replies: number };
}

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTickets() {
      try {
        setLoading(true);
        const res = await AdminApiService.get<{ items: SupportTicket[] }>('/admin/tickets');
        setTickets(res.items || []);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Lỗi tải danh sách tickets');
      } finally {
        setLoading(false);
      }
    }
    loadTickets();
  }, []);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <LifeBuoy className="w-5 h-5 text-violet-600" />
          Trung Tâm Hỗ Trợ Kỹ Thuật (Support Tickets)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tiếp nhận và xử lý các sự cố, yêu cầu tính năng từ khách hàng và doanh nghiệp.
        </p>
      </div>

      {/* ── Table ── */}
      <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
            Đang tải tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            Chưa có ticket hỗ trợ nào đang chờ xử lý
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Tiêu đề yêu cầu</th>
                  <th className="py-3.5 px-6">Doanh nghiệp</th>
                  <th className="py-3.5 px-6">Danh mục</th>
                  <th className="py-3.5 px-6">Mức độ</th>
                  <th className="py-3.5 px-6">Trạng thái</th>
                  <th className="py-3.5 px-6 text-right">Ngày gửi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                      {t.subject}
                    </td>

                    <td className="py-4 px-6 text-slate-700 dark:text-slate-300">
                      {t.tenantName || t.tenantId}
                    </td>

                    <td className="py-4 px-6">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                        {t.category}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          t.priority === 'critical'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : t.priority === 'high'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          t.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right text-slate-400">
                      {formatDate(t.createdAt)}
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

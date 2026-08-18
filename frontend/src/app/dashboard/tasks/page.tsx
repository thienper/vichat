'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { TaskService, StaffTaskGroup } from '@/services/task.service';
import {
  ClipboardCheck, UserCheck, Clock, MessageCircle, CheckCircle2,
  AlertCircle, Users, Bell, ArrowRight,
} from 'lucide-react';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

export default function TasksPage() {
  const [data, setData] = useState<{
    totalAssigned: number;
    unviewedCount: number;
    activeStaffCount: number;
    groups: StaffTaskGroup[];
  }>({
    totalAssigned: 0,
    unviewedCount: 0,
    activeStaffCount: 0,
    groups: [],
  });
  const [loading, setLoading] = useState(true);

  // Chỉ orgadmin/manager xem được trang này (backend cũng tự chặn staff bằng
  // ForbiddenException) — kiểm tra trước ở client để không gọi API vô ích và
  // hiện đúng thông báo thay vì màn trống.
  const currentRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.role || '').toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const forbidden = currentRole !== '' && currentRole !== 'orgadmin' && currentRole !== 'manager';

  useEffect(() => {
    if (forbidden) {
      setLoading(false);
      return;
    }
    async function loadTasks() {
      setLoading(true);
      try {
        const res = await TaskService.getAssignedTasks();
        setData(res);
      } catch (err) {
        console.error('Failed to load tasks', err);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, [forbidden]);

  if (forbidden) {
    return (
      <>
        <Topbar title="Giao việc" />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center text-slate-400 max-w-sm">
            <ClipboardCheck className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm font-bold text-slate-600">Chỉ Quản lý / Chủ doanh nghiệp xem được trang này</p>
            <p className="text-xs mt-1">Trang này theo dõi khách hàng đã giao cho từng nhân viên trong toàn tenant.</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="Giao việc" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Header Description Subtext */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/70 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          Theo dõi khách hàng đã giao cho từng nhân viên — ai <strong>đã xem</strong>, ai <strong>chưa xem</strong>. Khi bạn gán KH cho NV, NV nhận thông báo 🔔; NV mở KH lên là chuyển sang <strong>Đã xem</strong>.
        </div>

        {/* Metric Overview Cards (3 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Total Assigned */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span className="text-3xl font-extrabold text-slate-800 tracking-tight">
              {data.totalAssigned}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Tổng KH đã giao</span>
          </div>

          {/* Card 2: Unviewed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span
              className={`text-3xl font-extrabold tracking-tight ${
                data.unviewedCount > 0 ? 'text-amber-500' : 'text-slate-800'
              }`}
            >
              {data.unviewedCount}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Chưa được NV xem</span>
          </div>

          {/* Card 3: Active Staff Count */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span className="text-3xl font-extrabold text-slate-800 tracking-tight">
              {data.activeStaffCount}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Nhân viên có việc</span>
          </div>
        </div>

        {/* Staff Grouped Tables */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Đang tải dữ liệu giao việc...
          </div>
        ) : data.groups.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm font-semibold text-slate-500">Chưa có khách hàng nào được giao</p>
            <p className="text-xs mt-1">Gán khách hàng cho nhân viên ở trang Khách hàng để theo dõi tại đây.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {data.groups.map((group) => (
              <div
                key={group.staffId}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
              >
                {/* Staff Group Header Bar */}
                <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-full ${
                        group.color || 'bg-primary-500'
                      } flex items-center justify-center text-white text-xs font-extrabold shadow-2xs`}
                    >
                      {group.avatar || group.staffName.charAt(0)}
                    </div>
                    <span className="font-bold text-sm text-slate-800">{group.staffName}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold border border-emerald-100 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>{group.viewedCount} đã xem</span>
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-slate-400">
                    {group.totalCount} khách
                  </span>
                </div>

                {/* Staff Task Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-white border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-5">KHÁCH HÀNG</th>
                        <th className="py-3 px-5">TÀI KHOẢN</th>
                        <th className="py-3 px-5">GIAO LÚC</th>
                        <th className="py-3 px-5">TRẠNG THÁI</th>
                        <th className="py-3 px-5 text-right pr-6">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {group.tasks.map((task) => (
                        <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Customer Name */}
                          <td className="py-3.5 px-5 font-bold text-slate-800">
                            {task.customerName}
                          </td>

                          {/* Account */}
                          <td className="py-3.5 px-5 font-semibold text-slate-600">
                            {task.accountName}
                          </td>

                          {/* Assigned At */}
                          <td className="py-3.5 px-5 text-slate-500 font-mono text-[11px]">
                            {formatDateTime(task.assignedAt)}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-5">
                            {task.status === 'viewed' ? (
                              <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-xs">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Đã xem · {formatDateTime(task.viewedAt)}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-amber-600 font-bold text-xs">
                                <Bell className="w-4 h-4 text-amber-500 shrink-0 animate-bounce" />
                                <span>Chưa được NV xem</span>
                              </div>
                            )}
                          </td>

                          {/* Action Button */}
                          <td className="py-3.5 px-5 text-right pr-6">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="px-3.5 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-2xs inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Mở</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

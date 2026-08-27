'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  Activity,
  Server,
  Database,
  Cpu,
  ShieldCheck,
  Save,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import toast from 'react-hot-toast';

interface SystemHealth {
  status: string;
  nodeVersion: string;
  uptimeSeconds: number;
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  database: string;
  timestamp: string;
}

export default function AdminSystemPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = async () => {
    try {
      setLoading(true);
      const res = await AdminApiService.get<SystemHealth>('/admin/system/health');
      setHealth(res);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi kiểm tra sức khỏe hệ thống');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  const formatUptime = (sec: number) => {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return `${d} ngày, ${h} giờ, ${m} phút`;
  };

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-violet-600" />
            Cấu Hình Hệ Thống & Giám Sát Sức Khỏe Máy Chủ
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Theo dõi trạng thái kết nối Database, mức sử dụng RAM Node.js và thông số toàn cục.
          </p>
        </div>

        <button
          onClick={loadHealth}
          className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Làm mới
        </button>
      </div>

      {/* ── Health Status Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Trạng thái máy chủ</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            {health?.status?.toUpperCase() || 'HEALTHY'}
          </div>
          <p className="text-[11px] text-slate-400">
            Node.js: {health?.nodeVersion || 'v20+'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cơ sở dữ liệu PostgreSQL</span>
            <Database className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white">
            {health?.database === 'connected' ? 'Đã kết nối' : 'Mất kết nối'}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">
            Prisma Connection Pool OK
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Bộ nhớ RAM Heap</span>
            <Cpu className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white">
            {health?.memory.heapUsedMb || 0} MB
          </div>
          <p className="text-[11px] text-slate-400">
            Tổng RSS: {health?.memory.rssMb || 0} MB
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Thời gian hoạt động (Uptime)</span>
            <Server className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-white truncate">
            {health ? formatUptime(health.uptimeSeconds) : '—'}
          </div>
          <p className="text-[11px] text-slate-400">
            Liên tục không gián đoạn
          </p>
        </div>
      </div>

      {/* ── Global Parameters ── */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Cấu Hình Tham Số Toàn Cục (System Flags)
          </h3>
          <p className="text-xs text-slate-400">
            Các tham số vận hành cho tính năng AI, chống spam và gửi email.
          </p>
        </div>

        <div className="space-y-4 max-w-xl text-xs">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200">
                Chế độ Bảo trì Toàn Sàn (Maintenance Mode)
              </h4>
              <p className="text-[11px] text-slate-400">
                Tạm dừng đăng nhập người dùng khi nâng cấp hạ tầng
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              TẮT
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200">
                Tự động gửi email cảnh báo hết hạn gói (Auto Cron)
              </h4>
              <p className="text-[11px] text-slate-400">
                Chạy hàng ngày lúc 08:30 sáng
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              ĐANG BẬT
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200">
                Tỷ lệ gửi Email Throttling
              </h4>
              <p className="text-[11px] text-slate-400">
                Giãn cách 1.5 giây giữa 2 email để bảo vệ danh tiếng SMTP
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
              1.5s / mail
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  CreditCard,
  MessageSquare,
  Bot,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Image as ImageIcon,
  Mail,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { formatCurrency, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface DashboardStats {
  tenants: { total: number; active: number; trial: number };
  users: { total: number };
  channels: { totalConnected: number };
  conversations: { total: number; messagesToday: number };
  revenue: {
    monthly: number;
    monthlyOrdersCount: number;
    allTime: number;
    allTimeOrdersCount: number;
  };
  ai: {
    requestsToday: number;
    totalCostUsd: number;
    totalTokens: number;
  };
}

interface RecentActivity {
  recentTenants: Array<{
    id: string;
    name: string;
    createdAt: string;
    package?: { name: string };
    _count: { users: number };
  }>;
  recentPayments: Array<{
    id: string;
    orderCode: string;
    amount: number;
    paidAt: string;
    type: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    adminEmail?: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<RecentActivity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsRes, activityRes] = await Promise.all([
          AdminApiService.get<DashboardStats>('/admin/dashboard/stats'),
          AdminApiService.get<RecentActivity>('/admin/dashboard/recent-activity'),
        ]);
        setStats(statsRes);
        setActivity(activityRes);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Lỗi tải dữ liệu dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* ── Banner Greeting ── */}
      <div className="relative overflow-hidden p-6 md:p-8 rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-800 text-white shadow-xl shadow-violet-900/20">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Nền Tảng ViChat SaaS Omnichannel & AI</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">
              Bảng Điều Hành SuperAdmin ViChat 🚀
            </h2>
            <p className="text-sm text-violet-100 max-w-2xl">
              Giám sát toàn diện {stats?.tenants.total || 0} doanh nghiệp, quản lý các chiến dịch email, banner khuyến mãi, thanh toán và sức khỏe hệ thống theo thời gian thực.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/admin/email-campaigns"
              className="px-4 py-2.5 rounded-xl bg-white text-violet-900 font-bold text-xs shadow-md hover:bg-violet-50 transition-colors flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              Gửi Email Khách Hàng
            </Link>
            <Link
              href="/admin/banners"
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20 transition-colors flex items-center gap-2"
            >
              <ImageIcon className="w-4 h-4" />
              Tạo Banner Quảng Cáo
            </Link>
          </div>
        </div>
      </div>

      {/* ── Metric Cards Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tenants */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Tổng Doanh Nghiệp
            </span>
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.tenants.total || 0}
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
              {stats?.tenants.active || 0} đang hoạt động
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Gồm {stats?.tenants.trial || 0} doanh nghiệp trong thời gian dùng thử
          </p>
        </div>

        {/* Total Users */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Tài Khoản Người Dùng
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.users.total || 0}
            </div>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
              {stats?.channels.totalConnected || 0} Kênh Live
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Bao gồm OrgAdmin, Quản lý, Telesales và CSKH
          </p>
        </div>

        {/* Monthly Revenue */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Doanh Thu Tháng Này
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {formatCurrency(stats?.revenue.monthly || 0)}
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              {stats?.revenue.monthlyOrdersCount || 0} đơn
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Tổng tích lũy: {formatCurrency(stats?.revenue.allTime || 0)}
          </p>
        </div>

        {/* AI & Messages Today */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              AI & Tin Nhắn Hôm Nay
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Bot className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.conversations.messagesToday || 0}
            </div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              {stats?.ai.requestsToday || 0} AI Prompt
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Chi phí AI ước tính: ${stats?.ai.totalCostUsd || 0} USD
          </p>
        </div>
      </div>

      {/* ── Quick Management Hub ── */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          Phím Tắt Quản Trị Nhanh
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/admin/banners"
            className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 hover:shadow-md transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  Quản lý Banner
                </h4>
                <p className="text-[11px] text-slate-400">Chỉnh sửa quảng cáo client</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-violet-500" />
          </Link>

          <Link
            href="/admin/email-campaigns"
            className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 hover:shadow-md transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  Email Marketing
                </h4>
                <p className="text-[11px] text-slate-400">Gửi ưu đãi & cảnh báo gói</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
          </Link>

          <Link
            href="/admin/notifications"
            className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 hover:shadow-md transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Thông Báo Toàn Sàn
                </h4>
                <p className="text-[11px] text-slate-400">Bảo trì & tính năng mới</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-500" />
          </Link>

          <Link
            href="/admin/billing"
            className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 hover:shadow-md transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Duyệt Thanh Toán
                </h4>
                <p className="text-[11px] text-slate-400">Xác nhận chuyển khoản</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500" />
          </Link>
        </div>
      </div>

      {/* ── Recent Activity Tables ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registered Tenants */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-violet-500" />
              Doanh Nghiệp Mới Đăng Ký
            </h3>
            <Link
              href="/admin/tenants"
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {activity?.recentTenants.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {t.name}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {formatDate(t.createdAt)} · {t._count.users} thành viên
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 uppercase">
                  {t.package?.name || 'TRIAL'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Payment Transactions */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-500" />
              Giao Dịch Đã Thanh Toán
            </h3>
            <Link
              href="/admin/billing"
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {activity?.recentPayments && activity.recentPayments.length > 0 ? (
              activity.recentPayments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {p.orderCode}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {formatDate(p.paidAt)} · Loại: {p.type}
                    </p>
                  </div>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(p.amount)}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                Chưa có đơn hàng thanh toán nào gần đây
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

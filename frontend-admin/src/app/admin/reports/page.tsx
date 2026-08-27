'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  Users,
  Building2,
  Share2,
  Calendar,
  Loader2,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
} from 'lucide-react';
import PlatformLogo, { getPlatformMeta } from '@/components/common/PlatformLogo';
import { AdminApiService } from '@/services/admin-api.service';
import toast from 'react-hot-toast';

interface ChartData {
  packageDistribution: Array<{ name: string; count: number }>;
  channelDistribution: Array<{ platform: string; count: number }>;
  registrationTrend: Array<{ date: string; count: number }>;
}

export default function AdminReportsPage() {
  const [charts, setCharts] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('30d');

  useEffect(() => {
    async function loadCharts() {
      try {
        setLoading(true);
        const res = await AdminApiService.get<ChartData>('/admin/dashboard/charts');
        setCharts(res);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Lỗi tải biểu đồ báo cáo');
      } finally {
        setLoading(false);
      }
    }
    loadCharts();
  }, []);

  // Compute stats
  const totalPackages = charts?.packageDistribution?.reduce((acc, p) => acc + p.count, 0) || 0;
  const totalChannels = charts?.channelDistribution?.reduce((acc, c) => acc + c.count, 0) || 0;
  const totalRegistrations = charts?.registrationTrend?.reduce((acc, r) => acc + r.count, 0) || 0;

  // Recognized major platforms list
  const recognizedPlatforms = ['zalo', 'facebook', 'telegram', 'instagram', 'tiktok', 'shopee'];

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in-50 duration-300">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <BarChart3 className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              Báo Cáo Tăng Trưởng & Phân Tích Đa Chiều
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              Live Metrics
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Số liệu tăng trưởng doanh nghiệp mới, tỷ lệ phân bổ các gói cước và nền tảng kênh kết nối mạng xã hội toàn sàn.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
          {(['30d', '90d', 'all'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                timeRange === range
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {range === '30d' ? '30 ngày qua' : range === '90d' ? '90 ngày qua' : 'Toàn thời gian'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          <span>Đang tổng hợp báo cáo nền tảng ViChat...</span>
        </div>
      ) : (
        <div className="space-y-8">
          {/* ── 4 Highlight KPI Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Doanh nghiệp */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Doanh Nghiệp (Tenants)</p>
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">{totalPackages}</p>
                <span className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1 mt-1">
                  <TrendingUp className="w-3.5 h-3.5" /> +{totalRegistrations} shop tháng này
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
            </div>

            {/* Card 2: Kênh Kết Nối */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Kênh Mạng Xã Hội</p>
                <p className="text-3xl font-extrabold text-blue-600 mt-1.5">{totalChannels}</p>
                <span className="text-[11px] text-slate-400 font-medium block mt-1">
                  Zalo, FB, Tele, Insta, TikTok
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                <Share2 className="w-6 h-6" />
              </div>
            </div>

            {/* Card 3: Gói Pro & Enterprise */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Gói Trả Phí (Paid)</p>
                <p className="text-3xl font-extrabold text-emerald-600 mt-1.5">
                  {charts?.packageDistribution
                    .filter((p) => p.name.toLowerCase() !== 'free')
                    .reduce((a, b) => a + b.count, 0) || 0}
                </p>
                <span className="text-[11px] text-emerald-500 font-semibold block mt-1">
                  Đang hoạt động trên sàn
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            {/* Card 4: Sức Khỏe Nền Tảng */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Hệ Thống ViChat</p>
                <p className="text-3xl font-extrabold text-purple-600 dark:text-purple-400 mt-1.5">99.9%</p>
                <span className="text-[11px] text-purple-500 font-semibold flex items-center gap-1 mt-1">
                  <Activity className="w-3.5 h-3.5" /> Uptime API 24/7
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* ── Section: Social Media Omnichannel Breakdown ── */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Kênh Mạng Xã Hội Đã Kết Nối (Omnichannel Platforms)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Phân bố chi tiết số lượng tài khoản mạng xã hội mà các doanh nghiệp đã tích hợp vào ViChat.
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-full border border-blue-100 dark:border-blue-900/40">
                Tổng cộng: {totalChannels} tài khoản kết nối
              </span>
            </div>

            {/* Platform Grid with Real Logos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {charts?.channelDistribution && charts.channelDistribution.length > 0 ? (
                charts.channelDistribution.map((c) => {
                  const meta = getPlatformMeta(c.platform);
                  const percentage = totalChannels > 0 ? Math.round((c.count / totalChannels) * 100) : 0;

                  return (
                    <div
                      key={c.platform}
                      className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-purple-300 dark:hover:border-purple-700 transition-all shadow-xs group"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3.5">
                          <PlatformLogo platform={c.platform} size="lg" />
                          <div>
                            <strong className="block text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-600 transition">
                              {meta.name}
                            </strong>
                            <span className="text-xs text-slate-400 font-mono">
                              ID: {c.platform}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xl font-black text-slate-900 dark:text-white block font-mono">
                            {c.count}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">tài khoản</span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                          <span>Thị phần kết nối</span>
                          <span className="font-mono text-purple-600 dark:text-purple-400 font-bold">{percentage}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-purple-600 to-indigo-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-3 py-10 text-center text-xs text-slate-400">
                  Chưa có kênh mạng xã hội nào được liên kết trên sàn.
                </div>
              )}
            </div>

          </div>

          {/* ── Section: SaaS Subscriptions & Growth Trend ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Package Breakdown */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-purple-600" />
                  Phân Bổ Gói Dịch Vụ SaaS
                </h3>
                <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                  {totalPackages} Doanh nghiệp
                </span>
              </div>

              <div className="space-y-4">
                {charts?.packageDistribution.map((p) => {
                  const percentage = totalPackages > 0 ? Math.round((p.count / totalPackages) * 100) : 0;
                  const isEnterprise = p.name.toLowerCase() === 'enterprise';
                  const isPro = p.name.toLowerCase() === 'pro';

                  return (
                    <div key={p.name} className="space-y-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] uppercase font-extrabold ${
                              isEnterprise
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : isPro
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            Gói {p.name}
                          </span>
                        </div>
                        <span className="font-mono text-purple-600 dark:text-purple-400">
                          {p.count} doanh nghiệp ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isEnterprise
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                              : isPro
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-500'
                              : 'bg-slate-400'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Registration Growth Timeline */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                  Xu Hướng Đăng Ký Mới (30 Ngày)
                </h3>
                <span className="text-xs font-bold text-emerald-600">
                  +{totalRegistrations} Đăng ký
                </span>
              </div>

              {charts?.registrationTrend && charts.registrationTrend.length > 0 ? (
                <div className="space-y-3">
                  <div className="h-44 flex items-end gap-1 pt-6 px-2">
                    {charts.registrationTrend.slice(-20).map((r, idx) => {
                      const maxVal = Math.max(...charts.registrationTrend.map((item) => item.count), 1);
                      const heightPercent = Math.max(12, Math.round((r.count / maxVal) * 100));

                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                          {/* Tooltip */}
                          <div className="absolute -top-8 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-20">
                            {new Date(r.date).toLocaleDateString('vi-VN')}: <strong>{r.count}</strong> shop
                          </div>
                          <div
                            className="w-full bg-gradient-to-t from-purple-600 to-indigo-500 hover:from-purple-500 hover:to-indigo-400 rounded-t-md transition-all duration-300 shadow-xs"
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono px-2">
                    <span>30 ngày trước</span>
                    <span>15 ngày trước</span>
                    <span>Hôm nay</span>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">
                  Chưa có dữ liệu tăng trưởng trong kỳ này.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

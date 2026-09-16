'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import { useRouter } from 'next/navigation';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, BarChart2, ArrowRight, Bot, Send, RefreshCw,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi, CheckCircle2, CalendarClock, Phone, Sparkles, TrendingUp, Layers,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportService, OverviewKpiData } from '@/services/report.service';
import FloatingChannelBar from '@/components/dashboard/FloatingChannelBar';
import PlatformLogo from '@/components/common/PlatformLogo';
import DashboardFooter from '@/components/layout/DashboardFooter';
import DashboardInlineBanner from '@/components/banners/DashboardInlineBanner';


const quickAccessItems = [
  { Icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox', color: 'text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20', permissionKey: 'inbox' },
  { Icon: Users, label: 'Khách hàng', href: '/dashboard/customers', color: 'text-sky-500 bg-sky-500/10 hover:bg-sky-500/20', permissionKey: 'customers' },
  { Icon: Kanban, label: 'Giao việc', href: '/dashboard/tasks', color: 'text-purple-500 bg-purple-500/10 hover:bg-purple-500/20', permissionKey: 'tasks' },
  { Icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies', color: 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20', permissionKey: 'quick_replies' },
  { Icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports', color: 'text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20', permissionKey: 'reports' },
  { Icon: Settings, label: 'Cấu hình AI', href: '/dashboard/settings/ai', color: 'text-rose-500 bg-rose-500/10 hover:bg-rose-500/20', permissionKey: 'ai' },
  { Icon: Send, label: 'Gửi hàng loạt', href: '/dashboard/broadcast', color: 'text-blue-500 bg-blue-500/10 hover:bg-blue-500/20', permissionKey: 'broadcast' },
  { Icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff', color: 'text-teal-500 bg-teal-500/10 hover:bg-teal-500/20', permissionKey: 'staff' },
  { Icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment', color: 'text-violet-500 bg-violet-500/10 hover:bg-violet-500/20', permissionKey: 'payment' },
];

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<OverviewKpiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartRange, setChartRange] = useState<number>(7);
  const [unrepliedTab, setUnrepliedTab] = useState<'unreplied' | 'new'>('unreplied');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const currentUser = (() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const visibleQuickAccess = useMemo(() => {
    if (!currentUser) return quickAccessItems;
    const role = (currentUser.role || '').toLowerCase();
    if (role === 'orgadmin' || role === 'org_admin' || role === 'admin') return quickAccessItems;

    const eff = currentUser.effectivePermissions || currentUser.permissions || [];
    if (eff.length === 0) {
      if (role === 'manager') return quickAccessItems.filter((i) => i.permissionKey !== 'payment');
      const defaultStaff = ['inbox', 'customers', 'tasks', 'quick_replies'];
      return quickAccessItems.filter((i) => !i.permissionKey || defaultStaff.includes(i.permissionKey));
    }
    return quickAccessItems.filter((i) => !i.permissionKey || eff.includes(i.permissionKey));
  }, [currentUser]);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Chào buổi sáng' : now.getHours() < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

  const loadData = useCallback(async (range: number, isInitial = false) => {
    if (isInitial) setLoading(true);
    else setChartLoading(true);

    try {
      const res = await ReportService.getOverview(range);
      setData(res);
    } catch (err) {
      console.error('Failed to load overview report data:', err);
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(chartRange, true);
  }, [chartRange, loadData]);

  const chartData = data?.chartData || [];
  const maxChart = useMemo(() => {
    if (!chartData || chartData.length === 0) return 10;
    const maxVal = Math.max(...chartData.map((d) => Math.max(d.inbound, d.outbound)));
    return maxVal > 0 ? Math.ceil(maxVal * 1.15) : 10;
  }, [chartData]);

  const kpiData = useMemo(() => {
    if (!data) return [];
    const ch = data.channelsSummary;
    const channelSub = `${ch.zalo} Zalo · ${ch.facebook} FB · ${ch.telegram} Tele`;

    return [
      {
        value: String(ch.total),
        label: 'Tài khoản / Kênh',
        sub: channelSub,
        Icon: Pencil,
        theme: {
          iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
          borderHover: 'hover:border-sky-500/40',
          subColor: 'text-sky-600 dark:text-sky-400',
        },
      },
      {
        value: String(data.totalCustomers),
        label: 'Khách hàng',
        Icon: Users,
        theme: {
          iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
          borderHover: 'hover:border-indigo-500/40',
        },
      },
      {
        value: String(data.totalConversations),
        label: 'Hội thoại',
        Icon: MessageSquare,
        theme: {
          iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
          borderHover: 'hover:border-purple-500/40',
        },
      },
      {
        value: String(data.todayMessagesCount),
        label: 'Tin nhắn hôm nay',
        Icon: Mail,
        theme: {
          iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
          borderHover: 'hover:border-emerald-500/40',
        },
      },
      {
        value: String(data.unreadConversationsCount),
        label: 'Tin chưa đọc',
        Icon: BellRing,
        theme: {
          iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
          borderHover: 'hover:border-amber-500/40',
        },
      },
      {
        value: String(data.newChatCustomersCount),
        label: 'KH mới hôm nay',
        Icon: UserPlus,
        theme: {
          iconBg: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
          borderHover: 'hover:border-teal-500/40',
        },
      },
      {
        value: String(data.unrepliedCount),
        label: 'Cần phản hồi',
        sub: 'chờ xử lý',
        Icon: Clock,
        theme: {
          iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
          borderHover: 'hover:border-rose-500/40',
          subColor: 'text-rose-600 dark:text-rose-400',
        },
      },
    ];
  }, [data]);

  const pipelineData = data?.pipelineData || [];
  const totalPipeline = useMemo(() => pipelineData.reduce((sum, p) => sum + p.count, 0), [pipelineData]);

  const unrepliedCustomers = data?.unrepliedCustomers || [];
  const newCustomers = data?.newCustomers || [];

  const automationItems = useMemo(() => {
    const aiActive = data?.automationSummary?.aiEnabled;
    const scheduled = data?.automationSummary?.scheduledCount || 0;
    const tasks = data?.automationSummary?.tasksPendingCount || 0;

    return [
      {
        name: 'AI Tự Động Trả Lời',
        desc: aiActive ? 'Đang kích hoạt toàn hệ thống' : 'Đang tắt toàn hệ thống',
        status: aiActive ? 'Bật' : 'Tắt',
        statusColor: aiActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'bg-muted text-muted-foreground',
        iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
        Icon: Bot,
      },
      {
        name: 'Gửi Tin Hàng Loạt',
        desc: 'Chiến dịch gửi hàng loạt đa kênh',
        status: 'Sẵn sàng',
        statusColor: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
        iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
        Icon: Send,
      },
      {
        name: 'Nhắc Việc (Reminders)',
        desc: tasks > 0 ? `${tasks} công việc cần xử lý` : 'Không có việc trễ',
        status: tasks > 0 ? `${tasks} việc` : 'Tốt',
        statusColor: tasks > 0 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
        iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        Icon: RefreshCw,
      },
      {
        name: 'Tin Nhắn Hẹn Giờ',
        desc: scheduled > 0 ? `${scheduled} tin nhắn chờ gửi theo lịch` : 'Không có lịch chờ',
        status: scheduled > 0 ? `${scheduled} tin` : '—',
        statusColor: scheduled > 0 ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30' : 'bg-muted text-muted-foreground',
        iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        Icon: CalendarClock,
      },
    ];
  }, [data]);

  return (
    <>
      <Topbar title="Tổng quan" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* ================= Welcome Card (Greeting & Quick Actions) ================= */}
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden rounded-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 dark:bg-primary/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <CardContent className="p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 relative z-10">
            {/* Left Greeting Info */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border-primary/25 gap-1.5 rounded-full shadow-xs">
                  <Sparkles className="w-3 h-3" />
                  <span>Omnichannel AI Platform</span>
                </Badge>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold font-heading tracking-normal text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {greeting}, <span className="text-primary dark:text-primary-400">{currentUser?.displayName || currentUser?.username || data?.tenantName || 'Chủ shop'}</span> 👋
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {dateStr} · Hệ thống ghi nhận <span className="font-bold text-slate-900 dark:text-slate-100">{data?.unrepliedCount ?? 0}</span> hội thoại cần phản hồi
              </p>
            </div>

            {/* Right Action Column */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap w-full sm:w-auto">
              <Badge
                variant="outline"
                className="h-9 px-3.5 gap-2 font-semibold text-[11px] rounded-xl border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-xs justify-center select-none"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>
                  {data ? `${data.channelsSummary.connected} / ${data.channelsSummary.total} kênh kết nối` : 'Đang tải...'}
                </span>
              </Badge>

              <Button
                onClick={() => router.push('/dashboard/inbox')}
                className="h-9 px-4 text-xs font-bold gap-2 rounded-xl shadow-md shadow-primary/20 bg-primary hover:bg-primary-600 text-white cursor-pointer transition-all active:scale-[0.98]"
              >
                <Inbox className="w-4 h-4" />
                <span>Mở Hộp thư</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ================= Dashboard Inline Banner / Carousel (Hero Display) ================= */}
        <DashboardInlineBanner />

        {/* ================= Live Floating Multi-Channel Status Bar ================= */}
        <FloatingChannelBar />



        {/* ================= KPI Grid (Clean Cards & Subtle Shadows) ================= */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <Card key={i} className="border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 rounded-2xl">
                <Skeleton className="h-16 w-full rounded-xl" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3.5">
            {kpiData.map((kpi, idx) => (
              <Card
                key={idx}
                className={`border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-card-hover ${kpi.theme.borderHover} cursor-pointer group rounded-2xl`}
              >
                <CardContent className="p-3 sm:p-4 space-y-2 sm:space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xl sm:text-2xl font-semibold font-heading tracking-normal text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors tabular-nums">
                      {kpi.value}
                    </span>
                    <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${kpi.theme.iconBg}`}>
                      <kpi.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block truncate">{kpi.label}</span>
                    {kpi.sub && (
                      <span className={`text-[10px] font-bold block truncate mt-0.5 ${kpi.theme.subColor || 'text-primary'}`}>
                        {kpi.sub}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* ================= Action Alert Banner ================= */}
        {data && data.unrepliedCount > 0 && (
          <Card className="border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 shadow-xs rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4 flex-wrap sm:flex-nowrap">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-4 flex-1">
                <span className="text-3xl font-semibold font-heading text-amber-600 dark:text-amber-400 tabular-nums">{data.unrepliedCount}</span>
                <div className="space-y-0.5">
                  <strong className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    Hội thoại chưa trả lời đang chờ xử lý
                  </strong>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                    Truy cập Hộp thư để phản hồi ngay, đảm bảo SLA và nâng cao tỷ lệ chốt đơn.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/dashboard/inbox')}
                className="text-xs font-bold shrink-0 border-amber-500/40 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-700 dark:text-amber-300 rounded-xl cursor-pointer shadow-xs"
              >
                Xem ngay
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ================= Main Section: Double Bar Chart & Pipeline ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          
          {/* Double Bar Chart Card */}
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-300 flex items-center justify-center shadow-xs shrink-0">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold font-heading flex items-center gap-2 text-slate-900 dark:text-slate-100">
                    Biểu đồ tăng trưởng tin nhắn đa kênh
                  </CardTitle>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {chartRange === 1 ? 'Thống kê chi tiết theo khung giờ hôm nay' : `Thống kê xu hướng ${chartRange} ngày gần nhất`}
                  </p>
                </div>
              </div>

              {/* Time Range Filter Buttons & Hover Tooltip */}
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-end">
                {hoveredIndex !== null && chartData[hoveredIndex] && (
                  <div className="hidden sm:flex text-xs font-medium text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 items-center gap-3 animate-in fade-in duration-150 shadow-xs">
                    <span className="font-bold">{chartData[hoveredIndex].date}</span>
                    <span className="text-primary font-bold">
                      Nhận: {chartData[hoveredIndex].inbound}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      Gửi: {chartData[hoveredIndex].outbound}
                    </span>
                  </div>
                )}

                <div className="flex rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-slate-100/70 dark:bg-slate-800/70 p-0.5 max-w-full">
                  {[
                    { label: 'Hôm nay', value: 1 },
                    { label: '7 ngày', value: 7 },
                    { label: '14 ngày', value: 14 },
                    { label: '30 ngày', value: 30 },
                  ].map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setChartRange(r.value)}
                      className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        chartRange === r.value
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {loading || chartLoading ? (
                <Skeleton className="h-[230px] w-full rounded-xl" />
              ) : (
                <div className="relative flex gap-3 h-[230px]">
                  
                  {/* Y-axis Labels */}
                  <div className="flex flex-col justify-between text-[10px] text-slate-400 font-medium min-w-[28px] text-right pb-7 pt-1 font-mono">
                    {[
                      maxChart,
                      Math.round(maxChart * 0.75),
                      Math.round(maxChart * 0.5),
                      Math.round(maxChart * 0.25),
                      0,
                    ].map((v, i) => (
                      <span key={i}>{v}</span>
                    ))}
                  </div>

                  {/* Bar Chart Container */}
                  <div className="flex-1 flex flex-col relative">
                    
                    {/* Background Grid Lines */}
                    <div className="absolute inset-0 pb-7 flex flex-col justify-between pointer-events-none">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div key={i} className="w-full border-b border-slate-100 dark:border-slate-800/80 border-dashed" />
                      ))}
                    </div>

                    {/* Bars Grid */}
                    <div className="flex-1 flex items-end justify-between gap-1.5 sm:gap-3 z-10 pb-2 pt-1 px-1">
                      {chartData.map((d, i) => {
                        const isHovered = hoveredIndex === i;
                        const inPercent = maxChart > 0 ? (d.inbound / maxChart) * 100 : 0;
                        const outPercent = maxChart > 0 ? (d.outbound / maxChart) * 100 : 0;

                        return (
                          <div
                            key={i}
                            className={`flex-1 flex flex-col items-center h-full justify-end group relative transition-all rounded-xl p-1 cursor-pointer ${
                              isHovered ? 'bg-primary/5 dark:bg-primary/10 border border-primary/20 shadow-xs' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                            onMouseEnter={() => setHoveredIndex(i)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          >
                            {/* Hover Tooltip Popup */}
                            {isHovered && (
                              <div className="absolute -top-11 left-1/2 -translate-x-1/2 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-bold py-1.5 px-2.5 rounded-xl shadow-lg pointer-events-none whitespace-nowrap z-30 animate-in fade-in zoom-in-95">
                                <span>{d.date}: </span>
                                <span className="text-violet-300 dark:text-violet-700">{d.inbound} nhận</span>
                                <span> · </span>
                                <span className="text-emerald-300 dark:text-emerald-700">{d.outbound} gửi</span>
                              </div>
                            )}

                            {/* Two Column Bars Pair with Gradient Shading */}
                            <div className="w-full flex items-end justify-center gap-1.5 h-full pb-1">
                              {/* Inbound Bar (Purple Gradient) */}
                              <div className="w-full max-w-[14px] flex flex-col items-center h-full justify-end">
                                <div
                                  className={`w-full rounded-t-sm transition-all duration-300 bg-gradient-to-t from-primary to-violet-400 ${
                                    isHovered ? 'brightness-110 shadow-md shadow-primary/30' : 'opacity-90'
                                  }`}
                                  style={{
                                    height: inPercent > 0 ? `${Math.max(inPercent, 5)}%` : '3px',
                                    opacity: inPercent > 0 ? 1 : 0.25,
                                  }}
                                />
                              </div>

                              {/* Outbound Bar (Emerald Gradient) */}
                              <div className="w-full max-w-[14px] flex flex-col items-center h-full justify-end">
                                <div
                                  className={`w-full rounded-t-sm transition-all duration-300 bg-gradient-to-t from-emerald-600 to-emerald-400 ${
                                    isHovered ? 'brightness-110 shadow-md shadow-emerald-500/30' : 'opacity-90'
                                  }`}
                                  style={{
                                    height: outPercent > 0 ? `${Math.max(outPercent, 5)}%` : '3px',
                                    opacity: outPercent > 0 ? 1 : 0.25,
                                  }}
                                />
                              </div>
                            </div>

                            {/* X-axis Date/Time Label */}
                            <span
                              className={`text-[10px] tracking-normal mt-1 truncate transition-colors ${
                                isHovered ? 'text-primary font-bold scale-105' : 'text-slate-400 font-medium'
                              }`}
                            >
                              {d.date}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Chart Legend */}
              <div className="flex justify-center gap-8 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span className="w-3 h-3 rounded-xs bg-primary shadow-xs" /> Tin nhận (Inbound)
                </span>
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span className="w-3 h-3 rounded-xs bg-emerald-500 shadow-xs" /> Tin gửi (Outbound)
                </span>
              </div>
            </CardContent>
          </Card>

          {/* ================= Pipeline Card (Rich Stage Colors) ================= */}
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between rounded-2xl">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold font-heading flex items-center gap-2 text-slate-900 dark:text-slate-100">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Kanban className="w-4 h-4" />
                  </div>
                  <span>Pipeline khách hàng</span>
                </CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono font-bold rounded-full px-2">
                  {totalPipeline} KH
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                {pipelineData.map((stage, idx) => {
                  const stageThemes: Record<string, { bg: string; text: string; border: string }> = {
                    new: { bg: 'bg-sky-50 dark:bg-sky-950/20', text: 'text-sky-700 dark:text-sky-300', border: 'border-sky-200 dark:border-sky-800' },
                    contacted: { bg: 'bg-indigo-50 dark:bg-indigo-950/20', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800' },
                    interested: { bg: 'bg-amber-50 dark:bg-amber-950/20', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
                    quoted: { bg: 'bg-purple-50 dark:bg-purple-950/20', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800' },
                    closed: { bg: 'bg-emerald-50 dark:bg-emerald-950/20', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
                    lost: { bg: 'bg-rose-50 dark:bg-rose-950/20', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
                  };
                  const theme = stageThemes[stage.stage] || { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-900 dark:text-slate-100', border: 'border-slate-200 dark:border-slate-700' };

                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between text-xs p-2.5 rounded-xl border ${theme.bg} ${theme.border} transition-all hover:scale-[1.01]`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                        <span className={`font-semibold ${theme.text}`}>{stage.label}</span>
                      </div>
                      <span className="font-semibold font-heading text-slate-900 dark:text-slate-100 tabular-nums">{stage.count}</span>
                    </div>
                  );
                })}
              </div>
              <Button
                variant="outline"
                className="w-full text-xs font-bold gap-1.5 cursor-pointer mt-2 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => router.push('/dashboard/customers')}
              >
                <span>Xem chi tiết danh sách</span> <ArrowRight className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* ================= Bottom Grid: Unreplied & Automation ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          
          {/* Tabbed Customers List */}
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'unreplied' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('unreplied')}
                    className={`text-xs font-bold gap-1.5 h-8 sm:h-8.5 rounded-xl cursor-pointer transition-all flex-1 sm:flex-none ${
                      unrepliedTab === 'unreplied'
                        ? 'bg-primary text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" /> Chưa trả lời
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1 font-bold rounded-full bg-white/20 text-current">
                      {data?.unrepliedCount || 0}
                    </Badge>
                  </Button>
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'new' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('new')}
                    className={`text-xs font-bold gap-1.5 h-8 sm:h-8.5 rounded-xl cursor-pointer transition-all flex-1 sm:flex-none ${
                      unrepliedTab === 'new'
                        ? 'bg-primary text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Khách mới hôm nay
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1 font-bold rounded-full bg-white/20 text-current">
                      {newCustomers.length}
                    </Badge>
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-2 max-h-[340px] overflow-y-auto">
              {unrepliedTab === 'unreplied' ? (
                /* Tab 1: Unreplied Conversations */
                unrepliedCustomers.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 space-y-1">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Không có hội thoại nào bị trễ!</p>
                    <p className="text-[11px]">Tất cả khách hàng đã được phản hồi đầy đủ.</p>
                  </div>
                ) : (
                  unrepliedCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold font-heading">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{c.name}</span>
                            <Badge variant="destructive" className="px-1.5 py-0 text-[10px] font-bold rounded-full">
                              {c.duration}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <PlatformLogo platform={c.channel || 'zalo'} size="xs" />
                            <span>{c.channel} · {c.time}</span>
                          </span>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (c.conversationId) {
                              router.push(`/dashboard/inbox?convId=${c.conversationId}`);
                            } else if (c.id) {
                              router.push(`/dashboard/inbox?customerId=${c.id}`);
                            } else {
                              router.push('/dashboard/inbox');
                            }
                          }}
                          className="h-8 px-3 text-xs font-bold gap-1.5 shrink-0 bg-primary hover:bg-primary-600 text-white rounded-xl shadow-xs cursor-pointer active:scale-[0.98]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Chat
                        </Button>
                      </div>
                    );
                  })
                )
              ) : (
                /* Tab 2: New Customers Created Today */
                newCustomers.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 space-y-1">
                    <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Chưa có khách hàng mới hôm nay</p>
                    <p className="text-[11px]">Khách hàng mới phát sinh hội thoại lần đầu trong ngày sẽ xuất hiện tại đây.</p>
                  </div>
                ) : (
                  newCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold font-heading">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{c.name}</span>
                            <PlatformLogo platform={c.platform || c.channel || 'zalo'} size="xs" />
                            {c.phone && (
                              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-0.5">
                                <Phone className="w-2.5 h-2.5" /> {c.phone}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <PlatformLogo platform={c.channel || c.platform || 'zalo'} size="xs" />
                            <span>Kênh: {c.channel} · Tạo lúc: {c.time}</span>
                          </span>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (c.conversationId) {
                              router.push(`/dashboard/inbox?convId=${c.conversationId}`);
                            } else if (c.id) {
                              router.push(`/dashboard/inbox?customerId=${c.id}`);
                            } else {
                              router.push('/dashboard/inbox');
                            }
                          }}
                          className="h-8 px-3 text-xs font-bold gap-1.5 shrink-0 bg-primary hover:bg-primary-600 text-white rounded-xl shadow-xs cursor-pointer active:scale-[0.98]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Chat
                        </Button>
                      </div>
                    );
                  })
                )
              )}
            </CardContent>
          </Card>

          {/* ================= Automation List (Themed Badges) ================= */}
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold font-heading flex items-center gap-2 text-slate-900 dark:text-slate-100">
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <span>Tự động hóa</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-4 pt-0">
              {automationItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                    <item.Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 block truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">{item.desc}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.statusColor}`}
                  >
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* ================= Quick Access Tools ================= */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-primary" /> Phím tắt công cụ nhanh
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:flex gap-2 sm:gap-2.5 flex-wrap">
            {visibleQuickAccess.map((item, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={() => router.push(item.href)}
                className={`gap-2 text-[11px] sm:text-xs font-bold h-9 sm:h-9.5 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs justify-start sm:justify-center`}
              >
                <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                  <item.Icon className="w-3 h-3" />
                </div>
                <span className="text-slate-700 dark:text-slate-300 truncate">{item.label}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* ================= Dashboard Bottom Footer ================= */}
        <DashboardFooter />
      </div>
    </>
  );
}

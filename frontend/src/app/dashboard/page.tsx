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

const quickAccessItems = [
  { Icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox', color: 'text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20' },
  { Icon: Users, label: 'Khách hàng', href: '/dashboard/customers', color: 'text-sky-500 bg-sky-500/10 hover:bg-sky-500/20' },
  { Icon: Kanban, label: 'Giao việc', href: '/dashboard/tasks', color: 'text-purple-500 bg-purple-500/10 hover:bg-purple-500/20' },
  { Icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies', color: 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20' },
  { Icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports', color: 'text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20' },
  { Icon: Settings, label: 'Cấu hình AI', href: '/dashboard/settings/ai', color: 'text-rose-500 bg-rose-500/10 hover:bg-rose-500/20' },
  { Icon: Send, label: 'Gửi hàng loạt', href: '/dashboard/broadcast', color: 'text-blue-500 bg-blue-500/10 hover:bg-blue-500/20' },
  { Icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff', color: 'text-teal-500 bg-teal-500/10 hover:bg-teal-500/20' },
  { Icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment', color: 'text-violet-500 bg-violet-500/10 hover:bg-violet-500/20' },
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
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* ================= Welcome Banner (Vibrant Gradient Card) ================= */}
        <Card className="border-border/80 bg-gradient-to-r from-primary/10 via-indigo-500/5 to-sky-500/10 shadow-xs backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="px-2.5 py-0.5 text-[11px] font-semibold bg-primary/15 text-primary border-primary/30 gap-1.5 shadow-xs">
                  <Sparkles className="w-3 h-3" />
                  <span>Omnichannel AI Platform</span>
                </Badge>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {greeting}, <span className="bg-gradient-to-r from-primary via-indigo-500 to-sky-500 bg-clip-text text-transparent">{currentUser?.displayName || currentUser?.username || data?.tenantName || 'Chủ shop'}</span> 👋
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                {dateStr} · Hệ thống ghi nhận <span className="font-bold text-foreground">{data?.unrepliedCount ?? 0}</span> hội thoại cần phản hồi
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Badge variant="outline" className="h-10 px-3.5 gap-2 font-semibold text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  {data ? `${data.channelsSummary.connected} / ${data.channelsSummary.total} kênh kết nối` : 'Đang tải...'}
                </span>
              </Badge>
              <Button
                onClick={() => router.push('/dashboard/inbox')}
                className="h-10 px-4 text-xs font-bold gap-2 shadow-md shadow-primary/20 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white cursor-pointer"
              >
                <Inbox className="w-4 h-4" /> Mở Hộp thư
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ================= KPI Grid (Rich Colors & Hover Lift) ================= */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <Card key={i} className="border-border p-4">
                <Skeleton className="h-16 w-full" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
            {kpiData.map((kpi, idx) => (
              <Card
                key={idx}
                className={`border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${kpi.theme.borderHover} cursor-pointer group`}
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors">
                      {kpi.value}
                    </span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 ${kpi.theme.iconBg}`}>
                      <kpi.Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground block truncate">{kpi.label}</span>
                    {kpi.sub && (
                      <span className={`text-[11px] font-bold block truncate mt-0.5 ${kpi.theme.subColor || 'text-primary'}`}>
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
          <Card className="border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-orange-500/10 shadow-xs backdrop-blur-xs">
            <CardContent className="p-4 flex items-center gap-4 flex-wrap sm:flex-nowrap">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle className="w-5 h-5 animate-bounce" />
              </div>
              <div className="flex items-center gap-4 flex-1">
                <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">{data.unrepliedCount}</span>
                <div className="space-y-0.5">
                  <strong className="text-xs font-bold text-foreground block">
                    Hội thoại chưa trả lời đang chờ xử lý
                  </strong>
                  <p className="text-xs text-muted-foreground font-normal">
                    Truy cập Hộp thư để phản hồi ngay, đảm bảo SLA và giữ chân khách hàng tốt nhất.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/dashboard/inbox')}
                className="text-xs font-bold shrink-0 border-amber-500/40 bg-background/80 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 cursor-pointer shadow-xs"
              >
                Xem ngay
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ================= Main Section: Double Bar Chart & Pipeline ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          
          {/* Double Bar Chart Card */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                    Biểu đồ tăng trưởng tin nhắn đa kênh
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    {chartRange === 1 ? 'Thống kê chi tiết theo khung giờ hôm nay' : `Thống kê xu hướng ${chartRange} ngày gần nhất`}
                  </p>
                </div>
              </div>

              {/* Time Range Filter Buttons & Hover Tooltip */}
              <div className="flex items-center gap-3">
                {hoveredIndex !== null && chartData[hoveredIndex] && (
                  <div className="hidden sm:flex text-xs font-medium text-foreground bg-muted/80 px-3 py-1 rounded-lg border border-border items-center gap-3 animate-in fade-in duration-150 shadow-xs">
                    <span className="font-bold">{chartData[hoveredIndex].date}</span>
                    <span className="text-primary font-bold">
                      Nhận: {chartData[hoveredIndex].inbound}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      Gửi: {chartData[hoveredIndex].outbound}
                    </span>
                  </div>
                )}

                <div className="flex rounded-xl border border-border overflow-hidden bg-muted/40 p-0.5">
                  {[
                    { label: 'Hôm nay', value: 1 },
                    { label: '7 ngày', value: 7 },
                    { label: '14 ngày', value: 14 },
                    { label: '30 ngày', value: 30 },
                  ].map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setChartRange(r.value)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        chartRange === r.value
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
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
                  <div className="flex flex-col justify-between text-[10px] text-muted-foreground font-medium min-w-[28px] text-right pb-7 pt-1">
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
                        <div key={i} className="w-full border-b border-muted/40 border-dashed" />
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
                              isHovered ? 'bg-primary/10 dark:bg-primary/15 border border-primary/20 shadow-xs' : 'hover:bg-muted/40'
                            }`}
                            onMouseEnter={() => setHoveredIndex(i)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          >
                            {/* Hover Tooltip Popup */}
                            {isHovered && (
                              <div className="absolute -top-11 left-1/2 -translate-x-1/2 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-bold py-1.5 px-2.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap z-30 animate-in fade-in zoom-in-95">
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
                                  className={`w-full rounded-t-md transition-all duration-300 bg-gradient-to-t from-primary/90 to-indigo-500 ${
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
                                  className={`w-full rounded-t-md transition-all duration-300 bg-gradient-to-t from-emerald-600 to-emerald-400 ${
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
                              className={`text-[10px] tracking-tight mt-1 truncate transition-colors ${
                                isHovered ? 'text-primary font-bold scale-105' : 'text-muted-foreground font-medium'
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
              <div className="flex justify-center gap-8 pt-3 border-t border-border">
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <span className="w-3 h-3 rounded-xs bg-gradient-to-tr from-primary to-indigo-500 shadow-xs" /> Tin nhận (Inbound)
                </span>
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <span className="w-3 h-3 rounded-xs bg-gradient-to-tr from-emerald-600 to-emerald-400 shadow-xs" /> Tin gửi (Outbound)
                </span>
              </div>
            </CardContent>
          </Card>

          {/* ================= Pipeline Card (Rich Stage Colors) ================= */}
          <Card className="border-border bg-card shadow-xs flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Kanban className="w-4 h-4" />
                  </div>
                  <span>Pipeline khách hàng</span>
                </CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono font-bold">
                  {totalPipeline} KH
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                {pipelineData.map((stage, idx) => {
                  const stageThemes: Record<string, { bg: string; text: string; border: string }> = {
                    new: { bg: 'bg-sky-500/10', text: 'text-sky-700 dark:text-sky-300', border: 'border-sky-500/20' },
                    contacted: { bg: 'bg-indigo-500/10', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-500/20' },
                    interested: { bg: 'bg-amber-500/10', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-500/20' },
                    quoted: { bg: 'bg-purple-500/10', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-500/20' },
                    closed: { bg: 'bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-500/20' },
                    lost: { bg: 'bg-rose-500/10', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-500/20' },
                  };
                  const theme = stageThemes[stage.stage] || { bg: 'bg-muted/40', text: 'text-foreground', border: 'border-border' };

                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between text-xs p-2.5 rounded-xl border ${theme.bg} ${theme.border} transition-all hover:scale-[1.01]`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                        <span className={`font-bold ${theme.text}`}>{stage.label}</span>
                      </div>
                      <span className="font-extrabold text-foreground">{stage.count}</span>
                    </div>
                  );
                })}
              </div>
              <Button
                variant="outline"
                className="w-full text-xs font-bold gap-1.5 cursor-pointer mt-2"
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
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'unreplied' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('unreplied')}
                    className={`text-xs font-bold gap-1.5 h-8 cursor-pointer ${
                      unrepliedTab === 'unreplied' ? 'bg-primary text-primary-foreground shadow-xs' : ''
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" /> Chưa trả lời
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1 font-bold">
                      {data?.unrepliedCount || 0}
                    </Badge>
                  </Button>
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'new' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('new')}
                    className={`text-xs font-bold gap-1.5 h-8 cursor-pointer ${
                      unrepliedTab === 'new' ? 'bg-primary text-primary-foreground shadow-xs' : ''
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Khách mới hôm nay
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1 font-bold">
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
                  <div className="text-center py-12 text-muted-foreground space-y-1">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                    <p className="text-xs font-bold text-foreground">Không có hội thoại nào bị trễ!</p>
                    <p className="text-[11px]">Tất cả khách hàng đã được phản hồi đầy đủ.</p>
                  </div>
                ) : (
                  unrepliedCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-foreground truncate">{c.name}</span>
                            <Badge variant="destructive" className="px-1.5 py-0 text-[10px] font-bold">
                              {c.duration}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Users className="w-3 h-3 text-muted-foreground" /> {c.channel} · {c.time}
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
                          className="h-8 px-3 text-xs font-bold gap-1.5 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs cursor-pointer"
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
                  <div className="text-center py-12 text-muted-foreground space-y-1">
                    <Users className="w-8 h-8 mx-auto text-muted-foreground/50" />
                    <p className="text-xs font-bold text-foreground">Chưa có khách hàng mới hôm nay</p>
                    <p className="text-[11px]">Khách hàng mới phát sinh hội thoại lần đầu trong ngày sẽ xuất hiện tại đây.</p>
                  </div>
                ) : (
                  newCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    const platformBadgeColors: Record<string, string> = {
                      zalo: 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400',
                      telegram: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400',
                      facebook: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
                      fb_official: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
                    };
                    const badgeClass = platformBadgeColors[c.platform] || 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';

                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-foreground truncate">{c.name}</span>
                            <Badge variant="outline" className={`px-1.5 py-0 text-[10px] font-bold uppercase ${badgeClass}`}>
                              {c.platform}
                            </Badge>
                            {c.phone && (
                              <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-0.5">
                                <Phone className="w-2.5 h-2.5" /> {c.phone}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Users className="w-3 h-3 text-muted-foreground" /> Kênh: {c.channel} · Tạo lúc: {c.time}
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
                          className="h-8 px-3 text-xs font-bold gap-1.5 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs cursor-pointer"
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
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <span>Tự động hóa</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-4 pt-0">
              {automationItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/50 transition"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}>
                    <item.Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-xs text-foreground block truncate">{item.name}</span>
                    <span className="text-[10px] text-muted-foreground block truncate">{item.desc}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-bold px-2 py-0.5 ${item.statusColor}`}
                  >
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* ================= Quick Access Tools ================= */}
        <div className="pt-4 border-t border-border space-y-3">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-primary" /> Phím tắt công cụ nhanh
          </span>
          <div className="flex gap-2.5 flex-wrap">
            {quickAccessItems.map((item, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={() => router.push(item.href)}
                className={`gap-2 text-xs font-bold h-9.5 rounded-xl border-border/80 transition-all hover:scale-105 cursor-pointer shadow-xs`}
              >
                <div className={`w-5 h-5 rounded-md flex items-center justify-center ${item.color}`}>
                  <item.Icon className="w-3 h-3" />
                </div>
                <span>{item.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

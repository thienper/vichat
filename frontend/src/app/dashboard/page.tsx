'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import { useRouter } from 'next/navigation';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, BarChart2, ArrowRight, Bot, Send, RefreshCw,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi, CheckCircle2, CalendarClock, Phone,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportService, OverviewKpiData } from '@/services/report.service';

const quickAccessItems = [
  { Icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox' },
  { Icon: Users, label: 'Khách hàng', href: '/dashboard/customers' },
  { Icon: Kanban, label: 'Giao việc', href: '/dashboard/tasks' },
  { Icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies' },
  { Icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports' },
  { Icon: Settings, label: 'Cấu hình AI', href: '/dashboard/settings/ai' },
  { Icon: Send, label: 'Gửi hàng loạt', href: '/dashboard/broadcast' },
  { Icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff' },
  { Icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment' },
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
    const channelSub = `${ch.zalo} Zalo · ${ch.facebook} Facebook · ${ch.telegram} Telegram`;

    return [
      { value: String(ch.total), label: 'Tài khoản / Kênh', sub: channelSub, Icon: Pencil },
      { value: String(data.totalCustomers), label: 'Khách hàng', Icon: Users },
      { value: String(data.totalConversations), label: 'Hội thoại', Icon: MessageSquare },
      { value: String(data.todayMessagesCount), label: 'Tin nhắn hôm nay', Icon: Mail },
      { value: String(data.unreadConversationsCount), label: 'Tin chưa đọc', Icon: BellRing },
      { value: String(data.newChatCustomersCount), label: 'KH mới hôm nay', Icon: UserPlus },
      { value: String(data.unrepliedCount), label: 'Khách chưa trả lời', sub: 'cần phản hồi', Icon: Clock },
    ];
  }, [data]);

  const pipelineData = data?.pipelineData || [];
  const unrepliedCustomers = data?.unrepliedCustomers || [];
  const newCustomers = data?.newCustomers || [];

  const automationItems = useMemo(() => {
    const aiActive = data?.automationSummary?.aiEnabled;
    const scheduled = data?.automationSummary?.scheduledCount || 0;
    const tasks = data?.automationSummary?.tasksPendingCount || 0;

    return [
      {
        name: 'AI tự động trả lời',
        desc: aiActive ? 'Đang kích hoạt toàn hệ thống' : 'Đang tắt toàn hệ thống',
        status: aiActive ? 'Bật' : 'Tắt',
        Icon: Bot,
      },
      {
        name: 'Gửi tin hàng loạt',
        desc: 'Hệ thống gửi chiến dịch đa kênh',
        status: 'Sẵn sàng',
        Icon: Send,
      },
      {
        name: 'Nhắc việc (Reminders)',
        desc: tasks > 0 ? `${tasks} việc cần làm đang chờ` : 'Không có việc quá hạn',
        status: tasks > 0 ? `${tasks} việc` : 'Tốt',
        Icon: RefreshCw,
      },
      {
        name: 'Tin nhắn hẹn giờ',
        desc: scheduled > 0 ? `${scheduled} tin nhắn chờ gửi theo lịch` : 'Không có lịch chờ',
        status: scheduled > 0 ? `${scheduled} tin` : '—',
        Icon: CalendarClock,
      },
    ];
  }, [data]);

  return (
    <>
      <Topbar title="Tổng quan" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Welcome Banner */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {greeting}, {currentUser?.displayName || currentUser?.username || data?.tenantName || 'Chủ shop'} 👋
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                {dateStr} · Hệ thống ghi nhận {data?.unrepliedCount ?? 0} hội thoại cần phản hồi
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="h-9 px-3 gap-1.5 font-semibold text-xs border-border bg-muted/40">
                <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {data ? `${data.channelsSummary.connected} / ${data.channelsSummary.total} kết nối` : 'Đang tải...'}
                </span>
              </Badge>
              <Button
                onClick={() => router.push('/dashboard/inbox')}
                className="h-9 px-4 text-xs font-semibold gap-2 shadow-xs cursor-pointer"
              >
                <Inbox className="w-4 h-4" /> Mở Hộp thư
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* KPI Grid */}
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
              <Card key={idx} className="border-border bg-card shadow-xs hover:border-muted-foreground/30 transition-all">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold tracking-tight text-foreground">{kpi.value}</span>
                    <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                      <kpi.Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground block truncate">{kpi.label}</span>
                    {kpi.sub && (
                      <span className="text-[11px] font-semibold text-primary block truncate mt-0.5">
                        {kpi.sub}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Action Alert Banner */}
        {data && data.unrepliedCount > 0 && (
          <Card className="border-amber-500/30 bg-amber-500/5 shadow-xs">
            <CardContent className="p-4 flex items-center gap-4 flex-wrap sm:flex-nowrap">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-4 flex-1">
                <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">{data.unrepliedCount}</span>
                <div className="space-y-0.5">
                  <strong className="text-xs font-semibold text-foreground block">
                    Hội thoại chưa trả lời đang chờ phản hồi
                  </strong>
                  <p className="text-xs text-muted-foreground font-normal">
                    Truy cập Hộp thư để xử lý phản hồi cho khách hàng kịp thời tránh vi phạm SLA.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/dashboard/inbox')}
                className="text-xs font-semibold shrink-0 cursor-pointer"
              >
                Xem ngay
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Main Section: Modern Double Bar Chart & Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          
          {/* Double Bar Chart */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                    Biểu đồ cột tin nhắn đa kênh
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    {chartRange === 1 ? 'Thống kê theo khung giờ hôm nay' : `Thống kê chi tiết ${chartRange} ngày gần nhất`}
                  </p>
                </div>
              </div>

              {/* Time Range Filter Buttons & Hover Tooltip */}
              <div className="flex items-center gap-3">
                {hoveredIndex !== null && chartData[hoveredIndex] && (
                  <div className="hidden sm:flex text-xs font-medium text-foreground bg-muted/80 px-3 py-1 rounded-md border border-border items-center gap-3 animate-in fade-in duration-150">
                    <span className="font-bold">{chartData[hoveredIndex].date}</span>
                    <span className="text-primary font-semibold">
                      Nhận: {chartData[hoveredIndex].inbound}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Gửi: {chartData[hoveredIndex].outbound}
                    </span>
                  </div>
                )}

                <div className="flex rounded-md border border-border overflow-hidden bg-muted/30">
                  {[
                    { label: 'Hôm nay', value: 1 },
                    { label: '7 ngày', value: 7 },
                    { label: '14 ngày', value: 14 },
                    { label: '30 ngày', value: 30 },
                  ].map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setChartRange(r.value)}
                      className={`px-2.5 py-1 text-xs font-medium transition cursor-pointer border-r border-border last:border-r-0 ${
                        chartRange === r.value
                          ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                          : 'text-muted-foreground hover:bg-muted'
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
                            className={`flex-1 flex flex-col items-center h-full justify-end group relative transition-all rounded-lg p-1 cursor-pointer ${
                              isHovered ? 'bg-muted/60' : 'hover:bg-muted/30'
                            }`}
                            onMouseEnter={() => setHoveredIndex(i)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          >
                            {/* Hover Tooltip Popup for Mobile/Direct Hover */}
                            {isHovered && (
                              <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-semibold py-1 px-2 rounded shadow-md pointer-events-none whitespace-nowrap z-30">
                                <span>{d.date}: </span>
                                <span className="text-violet-300 dark:text-violet-700">{d.inbound} nhận</span>
                                <span> · </span>
                                <span className="text-emerald-300 dark:text-emerald-700">{d.outbound} gửi</span>
                              </div>
                            )}

                            {/* Two Column Bars Pair */}
                            <div className="w-full flex items-end justify-center gap-1 h-full pb-1">
                              {/* Inbound Bar (Purple) */}
                              <div className="w-full max-w-[14px] flex flex-col items-center h-full justify-end">
                                <div
                                  className={`w-full rounded-t-sm transition-all duration-300 bg-primary ${
                                    isHovered ? 'brightness-110 shadow-xs' : 'opacity-90'
                                  }`}
                                  style={{
                                    height: inPercent > 0 ? `${Math.max(inPercent, 4)}%` : '3px',
                                    opacity: inPercent > 0 ? 1 : 0.25,
                                  }}
                                />
                              </div>

                              {/* Outbound Bar (Emerald Green) */}
                              <div className="w-full max-w-[14px] flex flex-col items-center h-full justify-end">
                                <div
                                  className={`w-full rounded-t-sm transition-all duration-300 bg-emerald-500 ${
                                    isHovered ? 'brightness-110 shadow-xs' : 'opacity-90'
                                  }`}
                                  style={{
                                    height: outPercent > 0 ? `${Math.max(outPercent, 4)}%` : '3px',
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
                  <span className="w-3 h-3 rounded-xs bg-primary" /> Tin nhận (Inbound)
                </span>
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <span className="w-3 h-3 rounded-xs bg-emerald-500" /> Tin gửi (Outbound)
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Pipeline Card */}
          <Card className="border-border bg-card shadow-xs flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Kanban className="w-4 h-4 text-primary" /> Pipeline khách hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                {pipelineData.map((stage, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-muted/40 border border-border/60"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                      <span className="text-foreground font-medium">{stage.label}</span>
                    </div>
                    <span className="font-bold text-foreground">{stage.count}</span>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                className="w-full text-xs font-semibold gap-1.5 cursor-pointer"
                onClick={() => router.push('/dashboard/customers')}
              >
                <span>Xem danh sách chi tiết</span> <ArrowRight className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid: Unreplied & New Customers Tabbed Card */}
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
                    className="text-xs font-semibold gap-1.5 h-8 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" /> Chưa trả lời
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1">
                      {data?.unrepliedCount || 0}
                    </Badge>
                  </Button>
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'new' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('new')}
                    className="text-xs font-semibold gap-1.5 h-8 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Khách mới hôm nay
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1">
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
                    <p className="text-xs font-semibold text-foreground">Không có hội thoại nào bị trễ!</p>
                    <p className="text-[11px]">Tất cả khách hàng đã được phản hồi đầy đủ.</p>
                  </div>
                ) : (
                  unrepliedCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-foreground truncate">{c.name}</span>
                            <Badge variant="destructive" className="px-1.5 py-0 text-[10px] font-medium">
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
                          className="h-8 px-3 text-xs font-medium gap-1.5 shrink-0 cursor-pointer"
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
                    <p className="text-xs font-semibold text-foreground">Chưa có khách hàng mới hôm nay</p>
                    <p className="text-[11px]">Khách hàng mới phát sinh hội thoại lần đầu trong ngày sẽ xuất hiện tại đây.</p>
                  </div>
                ) : (
                  newCustomers.map((c, idx) => {
                    const avatarSrc = c.avatarUrl ? (c.avatarUrl.startsWith('http') ? c.avatarUrl : `https://${c.avatarUrl}`) : null;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                      >
                        <Avatar className="h-9 w-9 shrink-0">
                          {avatarSrc && <AvatarImage src={avatarSrc} alt={c.name} />}
                          <AvatarFallback className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                            {c.initial || c.name?.charAt(0)?.toUpperCase() || 'K'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-foreground truncate">{c.name}</span>
                            <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-semibold uppercase border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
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
                          className="h-8 px-3 text-xs font-medium gap-1.5 shrink-0 cursor-pointer"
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

          {/* Automation list */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Zap className="w-4 h-4 text-amber-500" /> Tự động hóa
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-4 pt-0">
              {automationItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30 border border-border/60"
                >
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <item.Icon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-xs text-foreground block truncate">{item.name}</span>
                    <span className="text-[10px] text-muted-foreground block truncate">{item.desc}</span>
                  </div>
                  <Badge
                    variant={item.status === 'Tắt' ? 'secondary' : 'default'}
                    className="text-[10px] px-2 py-0"
                  >
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Quick Access */}
        <div className="pt-4 border-t border-border space-y-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-primary" /> Phím tắt công cụ
          </span>
          <div className="flex gap-2 flex-wrap">
            {quickAccessItems.map((item, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={() => router.push(item.href)}
                className="gap-2 text-xs font-medium h-9 cursor-pointer"
              >
                <item.Icon className="w-3.5 h-3.5 text-muted-foreground" />
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

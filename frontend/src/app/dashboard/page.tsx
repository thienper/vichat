'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import { useRouter } from 'next/navigation';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, TrendingUp, ArrowRight, Bot, Send, RefreshCw,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi, CheckCircle2, CalendarClock, Phone,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

/**
 * Tạo đường cong Bezier mượt mà cho biểu đồ SVG
 */
function getSvgPath(points: { x: number; y: number }[], isArea = false, baselineY = 220) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;

  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 5;
    const cp1y = p1.y + (p2.y - p0.y) / 5;
    const cp2x = p2.x - (p3.x - p1.x) / 5;
    const cp2y = p2.y - (p3.y - p1.y) / 5;

    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }

  if (isArea) {
    const last = points[points.length - 1];
    const first = points[0];
    d += ` L ${last.x},${baselineY} L ${first.x},${baselineY} Z`;
  }
  return d;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<OverviewKpiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartRange, setChartRange] = useState<number>(7);
  const [unrepliedTab, setUnrepliedTab] = useState<'unreplied' | 'new'>('unreplied');
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null);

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
    return maxVal > 0 ? maxVal * 1.25 : 10;
  }, [chartData]);

  // Tọa độ tính toán cho SVG Area Chart
  const svgPoints = useMemo(() => {
    if (chartData.length === 0) return { inbound: [], outbound: [] };
    const svgWidth = 680;
    const startX = 35;
    const endX = svgWidth - 35;
    const usableWidth = endX - startX;
    const topY = 25;
    const baselineY = 210;
    const usableHeight = baselineY - topY;

    const inbound = chartData.map((d, i) => {
      const x = chartData.length === 1 ? svgWidth / 2 : startX + i * (usableWidth / (chartData.length - 1));
      const y = baselineY - (d.inbound / maxChart) * usableHeight;
      return { x, y };
    });

    const outbound = chartData.map((d, i) => {
      const x = chartData.length === 1 ? svgWidth / 2 : startX + i * (usableWidth / (chartData.length - 1));
      const y = baselineY - (d.outbound / maxChart) * usableHeight;
      return { x, y };
    });

    return { inbound, outbound };
  }, [chartData, maxChart]);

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

        {/* Main Section: Modern Curved Area Chart & Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          
          {/* Interactive Chart */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                    Biểu đồ tăng trưởng tin nhắn
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    {chartRange === 1 ? 'Thống kê chi tiết hôm nay (24 giờ)' : `Thống kê xu hướng trong ${chartRange} ngày qua`}
                  </p>
                </div>
              </div>

              {/* Time Range Filter Buttons */}
              <div className="flex items-center gap-2">
                {hoveredPointIndex !== null && chartData[hoveredPointIndex] && (
                  <div className="hidden sm:flex text-xs font-medium text-foreground bg-muted/70 px-3 py-1 rounded-md border border-border items-center gap-3 animate-in fade-in duration-150">
                    <span className="font-bold">{chartData[hoveredPointIndex].date}</span>
                    <span className="text-primary font-semibold">
                      Nhận: {chartData[hoveredPointIndex].inbound}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Gửi: {chartData[hoveredPointIndex].outbound}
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
                <Skeleton className="h-[240px] w-full rounded-xl" />
              ) : (
                <div className="relative flex gap-2 h-[240px]">
                  {/* Y-axis Labels */}
                  <div className="flex flex-col justify-between text-[10px] text-muted-foreground font-medium pr-2 min-w-[32px] text-right pb-6 pt-2">
                    {[
                      Math.round(maxChart),
                      Math.round(maxChart * 0.75),
                      Math.round(maxChart * 0.5),
                      Math.round(maxChart * 0.25),
                      0,
                    ].map((v, i) => (
                      <span key={i}>{v}</span>
                    ))}
                  </div>

                  {/* SVG Chart Area */}
                  <div className="flex-1 flex flex-col relative">
                    <svg
                      viewBox="0 0 680 250"
                      className="w-full flex-1 overflow-visible cursor-crosshair select-none"
                      onMouseLeave={() => setHoveredPointIndex(null)}
                    >
                      <defs>
                        {/* Gradient Purple for Inbound */}
                        <linearGradient id="inboundGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.0" />
                        </linearGradient>
                        {/* Gradient Emerald for Outbound */}
                        <linearGradient id="outboundGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Grid Lines */}
                      {[25, 71, 117, 163, 210].map((y) => (
                        <line
                          key={y}
                          x1="35"
                          y1={y}
                          x2="645"
                          y2={y}
                          stroke="currentColor"
                          className="text-muted/30"
                          strokeWidth="1"
                          strokeDasharray="4,4"
                        />
                      ))}

                      {/* Area Fills */}
                      {svgPoints.inbound.length > 1 && (
                        <path
                          d={getSvgPath(svgPoints.inbound, true, 210)}
                          fill="url(#inboundGrad)"
                          className="transition-all duration-300"
                        />
                      )}
                      {svgPoints.outbound.length > 1 && (
                        <path
                          d={getSvgPath(svgPoints.outbound, true, 210)}
                          fill="url(#outboundGrad)"
                          className="transition-all duration-300"
                        />
                      )}

                      {/* Active Hover Vertical Guide Line */}
                      {hoveredPointIndex !== null && svgPoints.inbound[hoveredPointIndex] && (
                        <line
                          x1={svgPoints.inbound[hoveredPointIndex].x}
                          y1="15"
                          x2={svgPoints.inbound[hoveredPointIndex].x}
                          y2="210"
                          stroke="currentColor"
                          className="text-primary/60 dark:text-primary/80"
                          strokeWidth="1.5"
                          strokeDasharray="3,3"
                        />
                      )}

                      {/* Curved Lines */}
                      {svgPoints.inbound.length > 1 && (
                        <path
                          d={getSvgPath(svgPoints.inbound, false)}
                          fill="none"
                          stroke="hsl(var(--primary))"
                          strokeWidth="3"
                          strokeLinecap="round"
                          className="transition-all duration-300 filter drop-shadow-xs"
                        />
                      )}
                      {svgPoints.outbound.length > 1 && (
                        <path
                          d={getSvgPath(svgPoints.outbound, false)}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          className="transition-all duration-300"
                        />
                      )}

                      {/* Points */}
                      {svgPoints.inbound.map((pIn, i) => {
                        const pOut = svgPoints.outbound[i];
                        const isHovered = hoveredPointIndex === i;

                        return (
                          <g key={i}>
                            {/* Inbound Circle */}
                            <circle
                              cx={pIn.x}
                              cy={pIn.y}
                              r={isHovered ? '6.5' : chartData.length > 15 ? '2.5' : '4'}
                              className="fill-primary stroke-white dark:stroke-slate-900 stroke-2 transition-all duration-150"
                            />
                            {/* Outbound Circle */}
                            {pOut && (
                              <circle
                                cx={pOut.x}
                                cy={pOut.y}
                                r={isHovered ? '6.5' : chartData.length > 15 ? '2.5' : '4'}
                                className="fill-emerald-500 stroke-white dark:stroke-slate-900 stroke-2 transition-all duration-150"
                              />
                            )}
                          </g>
                        );
                      })}

                      {/* Hit Zones for Hover */}
                      {chartData.map((_, i) => {
                        const stepWidth = 640 / Math.max(1, chartData.length);
                        const p = svgPoints.inbound[i];
                        if (!p) return null;
                        const x = p.x - stepWidth / 2;

                        return (
                          <rect
                            key={`hit-${i}`}
                            x={Math.max(0, x)}
                            y="0"
                            width={stepWidth}
                            height="240"
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredPointIndex(i)}
                          />
                        );
                      })}
                    </svg>

                    {/* X-axis date labels */}
                    <div className="flex justify-between text-[10px] text-muted-foreground font-medium pt-1 px-4">
                      {chartData.map((d, i) => {
                        // Rút gọn label nếu dữ liệu dài (ví dụ 30 ngày)
                        const showLabel = chartData.length <= 10 || i % Math.ceil(chartData.length / 7) === 0 || i === chartData.length - 1;
                        return (
                          <span
                            key={i}
                            className={`transition-colors cursor-pointer text-center ${
                              hoveredPointIndex === i ? 'text-primary font-bold scale-110' : ''
                            } ${!showLabel ? 'opacity-0 md:opacity-100' : ''}`}
                            onMouseEnter={() => setHoveredPointIndex(i)}
                          >
                            {d.date}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Chart Legend */}
              <div className="flex justify-center gap-8 pt-3 border-t border-border">
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <span className="w-3 h-3 rounded-full bg-primary" /> Tin nhận (Inbound)
                </span>
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <span className="w-3 h-3 rounded-full bg-emerald-500" /> Tin gửi (Outbound)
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
                  unrepliedCustomers.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {c.avatar}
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
                        onClick={() => router.push('/dashboard/inbox')}
                        className="h-8 px-3 text-xs font-medium gap-1.5 shrink-0 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat
                      </Button>
                    </div>
                  ))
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
                  newCustomers.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/60 hover:bg-muted/60 transition"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                          {c.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-foreground truncate">{c.name}</span>
                          <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium uppercase border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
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
                        onClick={() => router.push(c.conversationId ? '/dashboard/inbox' : '/dashboard/customers')}
                        className="h-8 px-3 text-xs font-medium gap-1.5 shrink-0 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat
                      </Button>
                    </div>
                  ))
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

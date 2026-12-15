'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  MessageSquare,
  Send,
  Clock,
  Zap,
  Search,
  Crown,
  Users,
  Store,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportService, PerformanceReportData } from '@/services/report.service';
import {
  PageContainer,
  SegmentedTabs,
  StatCard,
  StatGrid,
  DataTable,
  EmptyState,
  type DataTableColumn,
} from '@/components/shared';
import DashboardFooter from '@/components/layout/DashboardFooter';

function BarChart({ data }: { data: { label: string; value: number; percent: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2 sm:gap-3">
          <span className="min-w-[105px] sm:min-w-[140px] text-xs text-muted-foreground flex items-center gap-1.5 sm:gap-2 shrink-0 truncate">
            <span className={`w-2 h-2 rounded-full shrink-0 ${item.color}`} />
            <span className="truncate">{item.label}</span>
          </span>
          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${item.color} transition-all duration-500`}
              style={{ width: `${Math.max(item.percent, 1)}%` }}
            />
          </div>
          <span className="min-w-[65px] sm:min-w-[80px] text-right text-[11px] sm:text-xs text-muted-foreground font-medium shrink-0">
            {item.value} · {item.percent}%
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState('30');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<PerformanceReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ReportService.getPerformance({
        range: Number(dateRange) || 30,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setData(res);
      if (!startDate && res.dateRange?.from) {
        setStartDate(res.dateRange.from);
      }
      if (!endDate && res.dateRange?.to) {
        setEndDate(res.dateRange.to);
      }
    } catch (err) {
      console.error('Failed to load performance report:', err);
    } finally {
      setLoading(false);
    }
  }, [dateRange, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const kpiCards = useMemo(() => {
    if (!data) return [];
    return [
      {
        value: data.kpiCards.inboundMessages.toLocaleString('vi-VN'),
        label: 'Tin khách gửi đến',
        Icon: MessageSquare,
      },
      {
        value: data.kpiCards.outboundMessages.toLocaleString('vi-VN'),
        label: `Tin đã gửi (${data.kpiCards.aiMessages} AI)`,
        Icon: Send,
      },
      {
        value: String(data.kpiCards.unrepliedCount),
        label: 'KH chưa phản hồi',
        Icon: Clock,
      },
      {
        value: data.kpiCards.avgResponseTime,
        label: 'Tốc độ phản hồi (T.B)',
        Icon: Zap,
      },
    ];
  }, [data]);

  const staffPerformance = data?.staffPerformance || [];
  const channelFeedback = data?.channelFeedback || [];
  const unrepliedData = data?.unrepliedBreakdown || [];
  const responseSpeedData = data?.responseSpeedData || [];

  const kpiPlaceholders = [
    { value: '', label: 'Tin khách gửi đến', Icon: MessageSquare },
    { value: '', label: 'Tin đã gửi', Icon: Send },
    { value: '', label: 'KH chưa phản hồi', Icon: Clock },
    { value: '', label: 'Tốc độ phản hồi (T.B)', Icon: Zap },
  ];

  const staffColumns: DataTableColumn<PerformanceReportData['staffPerformance'][number]>[] = [
    {
      key: 'name',
      header: 'Nhân viên',
      className: 'whitespace-nowrap',
      cell: (s) => (
        <div className="flex items-center gap-2.5">
          {s.crown && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
          <Avatar className="h-7 w-7">
            {s.avatarUrl && <AvatarImage src={s.avatarUrl} alt={s.name} />}
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
              {s.avatar}
            </AvatarFallback>
          </Avatar>
          <div>
            <span className="font-semibold text-xs text-foreground block normal-case tracking-normal">{s.name}</span>
            <span className="text-[10px] text-muted-foreground font-mono">@{s.username}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      className: 'whitespace-nowrap text-xs',
      cell: (s) => (
        <Badge variant="outline" className="text-[10px] uppercase font-semibold">
          {s.role}
        </Badge>
      ),
    },
    { key: 'sent', header: 'Tin gửi tay', className: 'whitespace-nowrap text-xs font-medium', cell: (s) => s.sentManual },
    { key: 'speed', header: 'Tốc độ phản hồi', className: 'whitespace-nowrap text-xs', cell: (s) => s.responseTime },
    { key: 'assigned', header: 'Hội thoại được giao', className: 'whitespace-nowrap text-xs font-semibold text-primary', cell: (s) => s.assigned },
  ];

  const channelColumns: DataTableColumn<PerformanceReportData['channelFeedback'][number]>[] = [
    {
      key: 'name',
      header: 'Tài khoản kênh',
      className: 'whitespace-nowrap',
      cell: (ch) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-7 w-7">
            {ch.avatarUrl && <AvatarImage src={ch.avatarUrl} alt={ch.name} />}
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
              {ch.avatar}
            </AvatarFallback>
          </Avatar>
          <span className="font-semibold text-xs text-foreground">{ch.name}</span>
        </div>
      ),
    },
    {
      key: 'platform',
      header: 'Nền tảng',
      className: 'whitespace-nowrap text-xs',
      cell: (ch) => (
        <Badge variant="outline" className="text-[10px] uppercase font-semibold">
          {ch.platform}
        </Badge>
      ),
    },
    { key: 'sent', header: 'Tin đã gửi', className: 'whitespace-nowrap text-xs', cell: (ch) => ch.sentManual },
    { key: 'unreplied', header: 'KH chưa phản hồi', className: 'whitespace-nowrap text-xs font-semibold text-destructive', cell: (ch) => ch.unreplied },
    { key: 'speed', header: 'Tốc độ phản hồi', className: 'whitespace-nowrap text-xs', cell: (ch) => ch.responseTime },
  ];

  return (
    <>
      <Topbar title="Báo cáo hiệu suất" />
      <PageContainer className="select-none">
        {/* Header Filters */}
        <div className="flex items-center justify-between flex-wrap gap-3 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs font-semibold bg-muted/40 border-border">
              <Store className="w-3.5 h-3.5 text-primary" />
              <span>{data?.tenantName || 'Doanh nghiệp ViChat'}</span>
            </Badge>
            <span className="text-[11px] sm:text-xs text-muted-foreground hidden sm:inline">Dữ liệu thực tế 100% trong phạm vi doanh nghiệp</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap w-full sm:w-auto">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
              <span className="text-xs text-muted-foreground">Từ</span>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 flex-1 sm:w-36 min-w-[120px] text-xs bg-background"
              />
              <span className="text-xs text-muted-foreground">Đến</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 flex-1 sm:w-36 min-w-[120px] text-xs bg-background"
              />
              <Button size="sm" onClick={loadReport} className="h-8 text-xs gap-1.5 shadow-xs font-semibold cursor-pointer">
                <Search className="w-3.5 h-3.5" /> Lọc
              </Button>
            </div>

            <SegmentedTabs
              size="sm"
              aria-label="Khoảng thời gian"
              value={!startDate && !endDate ? dateRange : ''}
              onChange={(d) => {
                setDateRange(d);
                setStartDate('');
                setEndDate('');
              }}
              items={['7', '30', '90'].map((d) => ({ value: d, label: `${d} ngày` }))}
            />
          </div>
        </div>

        {/* 4 Metric Cards Grid */}
        <StatGrid cols={4}>
          {(kpiCards.length > 0 ? kpiCards : kpiPlaceholders).map((kpi) => (
            <StatCard
              key={kpi.label}
              label={kpi.label}
              value={kpi.value}
              icon={kpi.Icon}
              tone="slate"
              loading={loading}
            />
          ))}
        </StatGrid>

        {/* Staff Performance */}
        <DataTable
          title="Hiệu suất theo nhân viên (Dữ liệu thực tế)"
          icon={Users}
          columns={staffColumns}
          rows={staffPerformance}
          rowKey={(s) => String(s.id)}
          loading={loading}
          empty={<EmptyState bare title="Chưa có nhân viên nào trong doanh nghiệp." />}
        />

        {/* Channel Feedback */}
        <DataTable
          title="Phản hồi theo tài khoản kênh"
          icon={MessageSquare}
          columns={channelColumns}
          rows={channelFeedback}
          rowKey={(ch) => String(ch.id)}
          loading={loading}
          empty={<EmptyState bare title="Chưa có kênh nào được kết nối." />}
        />

        {/* Charts Grid: Response time and waiting time */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Clock className="w-4 h-4 text-primary" /> Phân loại thời gian chờ phản hồi
                <span className="text-muted-foreground font-normal text-xs">
                  · {data?.kpiCards.unrepliedCount || 0} hội thoại
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-32 w-full" /> : <BarChart data={unrepliedData} />}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Zap className="w-4 h-4 text-primary" /> Phân loại tốc độ phản hồi
                <span className="text-muted-foreground font-normal text-xs">
                  · trung vị {data?.kpiCards.avgResponseTime || '< 1 phút'}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-32 w-full" /> : <BarChart data={responseSpeedData} />}
            </CardContent>
          </Card>
        </div>

        {/* Footnotes */}
        <div className="pt-2 border-t border-border space-y-1">
          <p className="text-[11px] text-muted-foreground">
            * Dữ liệu được tính toán và đồng bộ trực tiếp theo thời gian thực từ cơ sở dữ liệu PostgreSQL.
          </p>
          <p className="text-[11px] text-muted-foreground">
            * &quot;Tin gửi tay&quot; tính tin nhắn nhân viên gửi trực tiếp. &quot;Tin đã gửi (có AI)&quot; bao gồm cả phản hồi tự động.
          </p>
        </div>

        {/* Dashboard Footer */}
        <DashboardFooter />
      </PageContainer>
    </>
  );
}

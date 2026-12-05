'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  MessageSquare, Send, Clock, Zap, Search, Crown, Users, Store, Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { ReportService, PerformanceReportData } from '@/services/report.service';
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

  return (
    <>
      <Topbar title="Báo cáo hiệu suất" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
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

            <div className="flex rounded-md border border-border overflow-hidden w-full sm:w-auto justify-center sm:justify-start">
              {['7', '30', '90'].map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    setDateRange(d);
                    setStartDate('');
                    setEndDate('');
                  }}
                  className={`flex-1 sm:flex-none px-3 py-1 text-xs font-medium border-r border-border last:border-r-0 transition cursor-pointer ${
                    dateRange === d && !startDate && !endDate
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {d} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Metric Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border-border p-3 sm:p-4">
                <Skeleton className="h-16 w-full" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {kpiCards.map((kpi, idx) => (
              <Card key={idx} className="border-border bg-card shadow-xs hover:border-muted-foreground/30 transition-all">
                <CardContent className="p-3 sm:p-4 space-y-1 sm:space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{kpi.value}</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                      <kpi.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground block truncate">{kpi.label}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Staff Performance */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Users className="w-4 h-4 text-primary" /> Hiệu suất theo nhân viên (Dữ liệu thực tế)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/40">
                    {['Nhân viên', 'Vai trò', 'Tin gửi tay', 'Tốc độ phản hồi', 'Hội thoại được giao'].map((h) => (
                      <TableHead key={h} className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : staffPerformance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                        Chưa có nhân viên nào trong doanh nghiệp.
                      </TableCell>
                    </TableRow>
                  ) : (
                    staffPerformance.map((s) => (
                      <TableRow key={s.id} className="hover:bg-muted/40">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            {s.crown && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
                            <Avatar className="h-7 w-7">
                              {s.avatarUrl && <AvatarImage src={s.avatarUrl} alt={s.name} />}
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                {s.avatar}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <span className="font-semibold text-xs text-foreground block">{s.name}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">@{s.username}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                            {s.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-medium">{s.sentManual}</TableCell>
                        <TableCell className="text-xs">{s.responseTime}</TableCell>
                        <TableCell className="text-xs font-semibold text-primary">{s.assigned}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Channel Feedback */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <MessageSquare className="w-4 h-4 text-primary" /> Phản hồi theo tài khoản kênh
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/40">
                    {['Tài khoản kênh', 'Nền tảng', 'Tin đã gửi', 'KH chưa phản hồi', 'Tốc độ phản hồi'].map((h) => (
                      <TableHead key={h} className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : channelFeedback.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                        Chưa có kênh nào được kết nối.
                      </TableCell>
                    </TableRow>
                  ) : (
                    channelFeedback.map((ch) => (
                      <TableRow key={ch.id} className="hover:bg-muted/40">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-7 w-7">
                              {ch.avatarUrl && <AvatarImage src={ch.avatarUrl} alt={ch.name} />}
                              <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                                {ch.avatar}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-semibold text-xs text-foreground">{ch.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                            {ch.platform}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{ch.sentManual}</TableCell>
                        <TableCell className="text-xs font-semibold text-destructive">{ch.unreplied}</TableCell>
                        <TableCell className="text-xs">{ch.responseTime}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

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
      </div>
    </>
  );
}

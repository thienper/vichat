'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  MessageSquare, Send, Phone, DollarSign, BarChart3, Clock, Zap,
  Search, Crown, Users, Kanban, Store,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

const kpiCards = [
  { value: '11,993', label: 'Tin khách gửi đến', Icon: MessageSquare },
  { value: '4', label: 'Tin đã gửi (có AI)', Icon: Send },
  { value: '0', label: 'Đã gọi lại', Icon: Phone },
  { value: '0', label: 'Doanh thu (đồng)', Icon: DollarSign },
  { value: '0%', label: 'Tỷ lệ chốt (đơn)', Icon: BarChart3 },
  { value: '18', label: 'KH chưa phản hồi', Icon: Clock },
  { value: '< 1 phút', label: 'Tổ phản hồi (T.B người)', Icon: Zap },
];

const staffPerformance = [
  { name: 'Chủ shop PRO', crown: true, avatar: 'C', color: 'bg-amber-500', sentManual: 1, responseTime: '< 1 phút', orders: 0, revenue: '0đ', assigned: 0, closed: 0, closeRate: '0%' },
  { name: 'Nghiêm Chí Thiện', crown: false, avatar: 'N', color: 'bg-emerald-500', sentManual: 0, responseTime: '—', orders: 0, revenue: '0đ', assigned: 1, closed: 0, closeRate: '0%' },
];

const channelFeedback = [
  { name: 'Chí Thiện', avatar: 'C', color: 'bg-amber-500', sentManual: 0, unreplied: 14, responseTime: '—', views: '' },
  { name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500', sentManual: 0, unreplied: 3, responseTime: '—', views: '' },
  { name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500', sentManual: 1, unreplied: 1, responseTime: '< 1 phút', views: '0 · 0%' },
];

const unrepliedData = [
  { label: '< 30 phút', value: 0, percent: 0, color: 'bg-emerald-500' },
  { label: '30 phút – 2 giờ', value: 0, percent: 0, color: 'bg-amber-500' },
  { label: '2 – 24 giờ', value: 0, percent: 0, color: 'bg-orange-500' },
  { label: '> 24 giờ (quá hạn)', value: 18, percent: 100, color: 'bg-destructive' },
];

const responseSpeedData = [
  { label: 'Nhanh (< 3 phút)', value: 1, percent: 100, color: 'bg-emerald-500' },
  { label: 'Vừa (3-10 phút)', value: 0, percent: 0, color: 'bg-amber-500' },
  { label: 'Chậm (> 10 phút)', value: 0, percent: 0, color: 'bg-destructive' },
];

const pipelineDistribution = [
  { label: 'Mới', value: 16, percent: 76, color: 'bg-sky-500' },
  { label: 'Đã liên hệ', value: 1, percent: 5, color: 'bg-indigo-500' },
  { label: 'Quan tâm', value: 2, percent: 10, color: 'bg-amber-500' },
  { label: 'Đã báo giá', value: 1, percent: 5, color: 'bg-purple-500' },
  { label: 'Đã chốt', value: 1, percent: 5, color: 'bg-emerald-500' },
  { label: 'Mất', value: 0, percent: 0, color: 'bg-destructive' },
];

function BarChart({ data }: { data: { label: string; value: number; percent: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, idx) => (
        <div key={idx} className="flex items-center gap-3">
          <span className="min-w-[140px] text-xs text-muted-foreground flex items-center gap-2 shrink-0">
            <span className={`w-2 h-2 rounded-full ${item.color}`} />
            {item.label}
          </span>
          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${item.color} transition-all duration-500`} style={{ width: `${Math.max(item.percent, 1)}%` }} />
          </div>
          <span className="min-w-[80px] text-right text-xs text-muted-foreground font-medium shrink-0">{item.value} · {item.percent}%</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState('30');

  return (
    <>
      <Topbar title="Báo cáo hiệu suất" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-background text-foreground transition-colors duration-200">
        {/* Header Filters */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs font-semibold bg-muted/40">
              <Store className="w-3.5 h-3.5 text-primary" /> Cửa hàng Test PRO
            </Badge>
            <span className="text-xs text-muted-foreground">Dữ liệu chỉ trong phạm vi doanh nghiệp này</span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Từ</span>
              <Input type="date" defaultValue="2026-07-05" className="h-8 w-36 text-xs" />
              <span className="text-xs text-muted-foreground">Đến</span>
              <Input type="date" defaultValue="2026-08-03" className="h-8 w-36 text-xs" />
              <Button size="sm" className="h-8 text-xs gap-1.5">
                <Search className="w-3.5 h-3.5" /> Lọc
              </Button>
            </div>

            <div className="flex rounded-md border border-border overflow-hidden">
              {['7', '30', '90'].map(d => (
                <button
                  key={d}
                  onClick={() => setDateRange(d)}
                  className={`px-3 py-1 text-xs font-medium border-r border-border last:border-r-0 transition ${
                    dateRange === d ? 'bg-primary text-primary-foreground font-semibold' : 'bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {d} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {kpiCards.map((kpi, idx) => (
            <Card key={idx} className="border-border bg-card shadow-xs">
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold tracking-tight text-foreground">{kpi.value}</span>
                  <div className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                    <kpi.Icon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <span className="text-xs font-medium text-muted-foreground block truncate">{kpi.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Staff Performance */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Users className="w-4 h-4 text-primary" /> Hiệu suất theo nhân viên
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/40">
                    {['Nhân viên', 'Tin gửi tay', 'Tổ phản hồi', 'Đơn tạo', 'Doanh thu', 'KH giao', 'KH chốt', 'Tỷ lệ chốt'].map(h => (
                      <TableHead key={h} className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffPerformance.map((s, idx) => (
                    <TableRow key={idx} className="hover:bg-muted/40">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {s.crown && <Crown className="w-4 h-4 text-amber-500" />}
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                              {s.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-xs text-foreground">{s.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{s.sentManual}</TableCell>
                      <TableCell className="text-xs">{s.responseTime}</TableCell>
                      <TableCell className="text-xs">{s.orders}</TableCell>
                      <TableCell className="text-xs font-semibold text-primary">{s.revenue}</TableCell>
                      <TableCell className="text-xs">{s.assigned}</TableCell>
                      <TableCell className="text-xs">{s.closed}</TableCell>
                      <TableCell className="text-xs">{s.closeRate}</TableCell>
                    </TableRow>
                  ))}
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
                    {['Tài khoản', 'Tin gửi tay', 'KH chưa phản hồi', 'Tổ phản hồi', 'Lượt chăm'].map(h => (
                      <TableHead key={h} className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap">{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {channelFeedback.map((ch, idx) => (
                    <TableRow key={idx} className="hover:bg-muted/40">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                              {ch.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-xs text-foreground">{ch.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{ch.sentManual}</TableCell>
                      <TableCell className="text-xs font-semibold text-destructive">{ch.unreplied}</TableCell>
                      <TableCell className="text-xs">{ch.responseTime}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{ch.views || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Clock className="w-4 h-4 text-primary" /> Khách chưa được phản hồi
                <span className="text-muted-foreground font-normal text-xs">· 18 hội thoại</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BarChart data={unrepliedData} />
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Zap className="w-4 h-4 text-primary" /> Tốc độ phản hồi
                <span className="text-muted-foreground font-normal text-xs">· trung vị &lt; 1 phút</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BarChart data={responseSpeedData} />
            </CardContent>
          </Card>
        </div>

        {/* Pipeline Distribution */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Kanban className="w-4 h-4 text-primary" /> Phân bổ pipeline khách hàng
              <span className="text-muted-foreground font-normal text-xs">· Tổng 21 KH</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart data={pipelineDistribution} />
          </CardContent>
        </Card>

        {/* Footnotes */}
        <div className="pt-2 border-t border-border space-y-1">
          <p className="text-[11px] text-muted-foreground">* &quot;Tin gửi tay&quot; chỉ tính tin nhắn viên gửi trực tiếp. &quot;Tin đã gửi (có AI)&quot; là tổng thực tế từ thống kê.</p>
          <p className="text-[11px] text-muted-foreground">* &quot;KH giao / chốt&quot; tính theo trạng thái hiện tại. Doanh thu / đơn tính theo ngày tạo đơn, loại trừ đơn huỷ.</p>
          <p className="text-[11px] text-muted-foreground">* &quot;Tổ phản hồi&quot; = trung vị thời gian từ tin khách gửi đến tin nhân viên trả lời. Phân tốc độ: Nhanh &lt; 3 phút · Vừa 3-10 phút · Chậm &gt; 10 phút.</p>
        </div>
      </div>
    </>
  );
}

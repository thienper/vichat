'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import { useRouter } from 'next/navigation';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, TrendingUp, ArrowRight, Bot, Send, RefreshCw, Cake, CalendarClock,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi, CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const kpiData = [
  { value: '3', label: 'Tài khoản / Kênh', sub: '1 Zalo · 1 Facebook · 1 Telegram', Icon: Pencil },
  { value: '21', label: 'Khách hàng', Icon: Users },
  { value: '22', label: 'Hội thoại', Icon: MessageSquare },
  { value: '0', label: 'Tin nhắn hôm nay', Icon: Mail },
  { value: '14', label: 'Tin chưa đọc', Icon: BellRing },
  { value: '0', label: 'KH chat mới', sub: '0 đã kết bạn', Icon: UserPlus },
  { value: '18', label: 'Khách chưa trả lời', sub: 'quá 30 phút', Icon: Clock },
];

const chartData = [
  { date: '28/07', inbound: 120, outbound: 80 },
  { date: '29/07', inbound: 280, outbound: 180 },
  { date: '30/07', inbound: 450, outbound: 350 },
  { date: '31/07', inbound: 380, outbound: 280 },
  { date: '01/08', inbound: 200, outbound: 150 },
  { date: '02/08', inbound: 150, outbound: 100 },
  { date: '03/08', inbound: 80, outbound: 50 },
];

const pipelineData = [
  { stage: 'Mới', count: 16, color: 'bg-sky-500' },
  { stage: 'Đã liên hệ', count: 1, color: 'bg-indigo-500' },
  { stage: 'Quan tâm', count: 2, color: 'bg-amber-500' },
  { stage: 'Đã báo giá', count: 1, color: 'bg-purple-500' },
  { stage: 'Đã chốt', count: 1, color: 'bg-emerald-500' },
  { stage: 'Mất', count: 0, color: 'bg-rose-500' },
];

const unrepliedCustomers = [
  { name: 'Nguyễn Thành', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '06:59 04/07', avatar: 'N' },
  { name: 'Thanh Dinh', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '10:02 04/07', avatar: 'T' },
  { name: 'Nguyễn Thành', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:14 04/07', avatar: 'N' },
  { name: 'Ngọc Hân', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:27 04/07', avatar: 'N' },
  { name: 'huxiong', channel: 'Chí Thiện', duration: '≥ 27 ngày', time: '22:21 06/07', avatar: 'H' },
  { name: 'Tro Ly Hang Moon', channel: 'Chí Thiện', duration: '≥ 25 ngày', time: '09:10 09/07', avatar: 'T' },
];

const automationItems = [
  { name: 'AI tự động trả lời', desc: 'Khi switch đang TẮT toàn hệ thống', status: 'Tắt', Icon: Bot },
  { name: 'Gửi tin hàng loạt', desc: 'Chưa có chiến dịch đang chạy', status: 'Tắt', Icon: Send },
  { name: 'Nhắc tự động (Follow-up)', desc: 'Chưa tạo quy tắc nhắc', status: 'Tắt', Icon: RefreshCw },
  { name: 'Chúc mừng sinh nhật KH', desc: 'Đang tắt', status: 'Tắt', Icon: Cake },
  { name: 'Bài đăng đã lên lịch', desc: 'Không có bài đăng chờ', status: '—', Icon: CalendarClock },
];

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
  const [unrepliedTab, setUnrepliedTab] = useState<'unreplied' | 'new'>('unreplied');
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Chào buổi sáng' : now.getHours() < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const maxChart = Math.max(...chartData.map(d => Math.max(d.inbound, d.outbound)));

  return (
    <>
      <Topbar title="Tổng quan" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-background text-foreground transition-colors duration-200">
        
        {/* Welcome Banner - Clean Neutral Slate Card */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {greeting}, Chủ shop PRO 👋
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                {dateStr} · Hệ thống ghi nhận 18 hội thoại cần phản hồi
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="h-9 px-3 gap-1.5 font-semibold text-xs border-border bg-muted/40">
                <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                <span>3 / 3 kết nối</span>
              </Badge>
              <Button
                onClick={() => router.push('/dashboard/inbox')}
                className="h-9 px-4 text-xs font-semibold gap-2"
              >
                <Inbox className="w-4 h-4" /> Mở Hộp thư
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* KPI Grid */}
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
                  {kpi.sub && <span className="text-[11px] font-semibold text-primary block truncate mt-0.5">{kpi.sub}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Alert Banner */}
        <Card className="border-amber-500/30 bg-amber-500/5 shadow-xs">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-4 flex-1">
              <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">18</span>
              <div className="space-y-0.5">
                <strong className="text-xs font-semibold text-foreground block">Hội thoại chưa trả lời quá 30 phút</strong>
                <p className="text-xs text-muted-foreground font-normal">Truy cập Hộp thư để xử lý phản hồi cho khách hàng kịp thời</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/dashboard/inbox')}
              className="text-xs font-semibold shrink-0"
            >
              Xem ngay
            </Button>
          </CardContent>
        </Card>

        {/* Main Section: Chart & Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          {/* Chart */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <TrendingUp className="w-4 h-4 text-primary" /> Thống kê tin nhắn 7 ngày qua
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 h-[220px]">
                <div className="flex flex-col justify-between text-[10px] text-muted-foreground font-medium pr-2 min-w-[30px] text-right">
                  {[600, 500, 400, 300, 200, 100, 0].map(v => <span key={v}>{v}</span>)}
                </div>
                <div className="flex-1 flex flex-col">
                  <svg viewBox="0 0 700 280" className="w-full flex-1">
                    {[0, 40, 80, 120, 160, 200, 240].map(y => (
                      <line key={y} x1="0" y1={y} x2="700" y2={y} stroke="currentColor" className="text-muted/30" strokeWidth="1" strokeDasharray="4,4" />
                    ))}
                    <polyline fill="none" stroke="currentColor" className="text-primary" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                      points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.inbound / maxChart) * 240}`).join(' ')} />
                    <polyline fill="none" stroke="currentColor" className="text-emerald-500" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                      points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.outbound / maxChart) * 240}`).join(' ')} />
                    {chartData.map((d, i) => <circle key={`i${i}`} cx={i * 100 + 50} cy={260 - (d.inbound / maxChart) * 240} r="4" className="fill-primary" />)}
                    {chartData.map((d, i) => <circle key={`o${i}`} cx={i * 100 + 50} cy={260 - (d.outbound / maxChart) * 240} r="4" className="fill-emerald-500" />)}
                  </svg>
                  <div className="flex justify-around text-[10px] text-muted-foreground font-medium pt-2">
                    {chartData.map((d, i) => <span key={i}>{d.date}</span>)}
                  </div>
                </div>
              </div>
              <div className="flex justify-center gap-6 pt-3 border-t border-border">
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Tin nhận (Inbound)
                </span>
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Tin gửi (Outbound)
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Pipeline */}
          <Card className="border-border bg-card shadow-xs flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Kanban className="w-4 h-4 text-primary" /> Pipeline khách hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                {pipelineData.map((stage, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-muted/40 border border-border/60">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                      <span className="text-foreground font-medium">{stage.stage}</span>
                    </div>
                    <span className="font-bold text-foreground">{stage.count}</span>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                className="w-full text-xs font-semibold gap-1.5"
                onClick={() => router.push('/dashboard/customers')}
              >
                <span>Xem danh sách chi tiết</span> <ArrowRight className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid: Unreplied & Automation */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          {/* Unreplied List */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'unreplied' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('unreplied')}
                    className="text-xs font-semibold gap-1.5 h-8"
                  >
                    <Clock className="w-3.5 h-3.5" /> Chưa trả lời
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] ml-1">18</Badge>
                  </Button>
                  <Button
                    size="sm"
                    variant={unrepliedTab === 'new' ? 'default' : 'outline'}
                    onClick={() => setUnrepliedTab('new')}
                    className="text-xs font-semibold h-8"
                  >
                    Khách mới hôm nay · 0
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-2 max-h-[340px] overflow-y-auto">
              {unrepliedCustomers.map((c, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/60 hover:bg-muted/60 transition">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {c.avatar}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-foreground">{c.name}</span>
                      <Badge variant="destructive" className="px-1.5 py-0 text-[10px] font-medium">{c.duration}</Badge>
                    </div>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Users className="w-3 h-3 text-muted-foreground" /> {c.channel} · {c.time}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => router.push('/dashboard/inbox')}
                    className="h-8 px-3 text-xs font-medium gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </Button>
                </div>
              ))}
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
                <div key={idx} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30 border border-border/60">
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <item.Icon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-xs text-foreground block truncate">{item.name}</span>
                    <span className="text-[10px] text-muted-foreground block truncate">{item.desc}</span>
                  </div>
                  <Badge variant={item.status === 'Tắt' ? 'secondary' : 'default'} className="text-[10px] px-2 py-0">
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
                className="gap-2 text-xs font-medium h-9"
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

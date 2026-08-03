'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, TrendingUp, ArrowRight, Bot, Send, RefreshCw, Cake, CalendarClock,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi,
} from 'lucide-react';

const kpiData = [
  { value: '3', label: 'Tài khoản / Kênh', sub: '1 Zalo · 1 Facebook · 1 Telegram', subLink: '3 kết nối', Icon: Pencil, color: 'text-primary-500' },
  { value: '21', label: 'Khách hàng', Icon: Users, color: 'text-violet-500' },
  { value: '22', label: 'Hội thoại', Icon: MessageSquare, color: 'text-primary-500' },
  { value: '0', label: 'Tin nhắn hôm nay', Icon: Mail, color: 'text-emerald-500' },
  { value: '14', label: 'Tin chưa đọc', Icon: BellRing, color: 'text-amber-500' },
  { value: '0', label: 'KH chat mới hôm nay', sub: '0 đã kết bạn', Icon: UserPlus, color: 'text-orange-500' },
  { value: '18', label: 'Khách chưa trả lời', sub: 'quá 30 phút', Icon: Clock, color: 'text-red-500' },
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
  { stage: 'Mới', count: 16, color: 'bg-blue-500' },
  { stage: 'Đã liên hệ', count: 1, color: 'bg-violet-500' },
  { stage: 'Quan tâm', count: 2, color: 'bg-amber-500' },
  { stage: 'Đã báo giá', count: 1, color: 'bg-orange-500' },
  { stage: 'Đã chốt', count: 1, color: 'bg-emerald-500' },
  { stage: 'Mất', count: 0, color: 'bg-red-500' },
];

const unrepliedCustomers = [
  { name: 'Nguyễn Thành', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '06:59 04/07', avatar: 'N', color: 'bg-emerald-500' },
  { name: 'Thanh Dinh', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '10:02 04/07', avatar: 'T', color: 'bg-violet-500' },
  { name: 'Nguyễn Thành', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:14 04/07', avatar: 'N', color: 'bg-red-500' },
  { name: 'Ngọc Hân', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:27 04/07', avatar: 'N', color: 'bg-orange-500' },
  { name: 'huxiong', channel: 'Chí Thiện', duration: '≥ 27 ngày', time: '22:21 06/07', avatar: 'H', color: 'bg-blue-500' },
  { name: 'Tro Ly Hang Moon', channel: 'Chí Thiện', duration: '≥ 25 ngày', time: '09:10 09/07', avatar: 'T', color: 'bg-amber-500' },
];

const automationItems = [
  { name: 'AI tự động trả lời', desc: 'Khi switch đang TẮT toàn hệ thống', status: 'Tắt', Icon: Bot, color: 'text-violet-500' },
  { name: 'Gửi tin hàng loạt', desc: 'Chưa có chiến dịch đang chạy', status: 'Tắt', Icon: Send, color: 'text-red-500' },
  { name: 'Nhắc tự động (Follow-up)', desc: 'Chưa tạo quy tắc nhắc', status: 'Tắt', Icon: RefreshCw, color: 'text-amber-500' },
  { name: 'Chúc mừng sinh nhật KH', desc: 'Đang tắt', status: 'Tắt', Icon: Cake, color: 'text-pink-500' },
  { name: 'Bài đăng đã lên lịch', desc: 'Không có bài đăng chờ', status: '—', Icon: CalendarClock, color: 'text-primary-500' },
];

const quickAccessItems = [
  { Icon: Inbox, label: 'Hộp thư' },
  { Icon: Users, label: 'Khách hàng' },
  { Icon: Kanban, label: 'Pipeline KH' },
  { Icon: Zap, label: 'Trả lời nhanh' },
  { Icon: BarChart3, label: 'Báo cáo' },
  { Icon: Settings, label: 'Cấu hình AI' },
  { Icon: Send, label: 'Gửi hàng loạt' },
  { Icon: UserCog, label: 'Nhân viên' },
  { Icon: CreditCard, label: 'Gói của tôi' },
];

export default function DashboardPage() {
  const [unrepliedTab, setUnrepliedTab] = useState<'unreplied' | 'new'>('unreplied');
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Chào buổi sáng' : now.getHours() < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const maxChart = Math.max(...chartData.map(d => Math.max(d.inbound, d.outbound)));

  return (
    <>
      <Topbar title="Tổng quan" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">

        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-primary-600 via-primary-500 to-primary-400 rounded-2xl px-7 py-5 flex items-center justify-between animate-in fade-in">
          <div>
            <h2 className="text-xl font-bold text-white">{greeting}, Chủ shop PRO</h2>
            <p className="text-sm text-white/70 mt-0.5">{dateStr} · Hôm nay có 18 việc cần chú ý</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 text-white text-sm font-medium">
              <Wifi className="w-3.5 h-3.5" /> 3 / 3 kết nối
            </span>
            <button className="px-4 py-2 rounded-lg bg-white/15 text-white text-sm font-medium border border-white/25 hover:bg-white/25 transition cursor-pointer">
              <Inbox className="w-4 h-4 inline mr-1.5 -mt-0.5" /> Mở Hộp thư
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-7 gap-3">
          {kpiData.map((kpi, idx) => (
            <div key={idx} className="bg-white rounded-xl p-4 border border-slate-200 hover:shadow-md transition-shadow space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-slate-800">{kpi.value}</span>
                <kpi.Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <span className="text-xs text-slate-500 block">{kpi.label}</span>
              {kpi.sub && <span className="text-xs text-primary-500 cursor-pointer hover:underline block">{kpi.sub}</span>}
              {kpi.subLink && <span className="text-xs text-primary-500 cursor-pointer hover:underline block">{kpi.subLink}</span>}
            </div>
          ))}
        </div>

        {/* Alert Banner */}
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl px-5 py-3.5 flex items-center gap-4">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <span className="text-xs font-bold text-red-500 uppercase tracking-wide">Cần xử lý</span>
          <div className="flex items-center gap-4 flex-1 ml-4 pl-4 border-l-2 border-red-200">
            <span className="text-3xl font-extrabold text-red-500">18</span>
            <div>
              <strong className="text-slate-700">Hội thoại chưa trả lời</strong>
              <p className="text-sm text-slate-500 m-0">quá 30 phút — bấm để vào Hộp thư</p>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-[1fr_320px] gap-4">
          {/* Chart */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary-500" /> Tin nhắn 7 ngày qua
            </h3>
            <div className="flex gap-2 h-[220px] mb-3">
              <div className="flex flex-col justify-between text-[10px] text-slate-400 pr-2 min-w-[30px] text-right">
                {[600, 500, 400, 300, 200, 100, 0].map(v => <span key={v}>{v}</span>)}
              </div>
              <div className="flex-1 flex flex-col">
                <svg viewBox="0 0 700 280" className="w-full flex-1">
                  {[0, 40, 80, 120, 160, 200, 240].map(y => (
                    <line key={y} x1="0" y1={y} x2="700" y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4,4" />
                  ))}
                  <polyline fill="none" stroke="#086AD8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.inbound / maxChart) * 240}`).join(' ')} />
                  <polyline fill="none" stroke="#22C55E" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.outbound / maxChart) * 240}`).join(' ')} />
                  {chartData.map((d, i) => <circle key={`i${i}`} cx={i * 100 + 50} cy={260 - (d.inbound / maxChart) * 240} r="4" fill="#086AD8" />)}
                  {chartData.map((d, i) => <circle key={`o${i}`} cx={i * 100 + 50} cy={260 - (d.outbound / maxChart) * 240} r="4" fill="#22C55E" />)}
                </svg>
                <div className="flex justify-around text-[10px] text-slate-400 pt-2">
                  {chartData.map((d, i) => <span key={i}>{d.date}</span>)}
                </div>
              </div>
            </div>
            <div className="flex justify-center gap-6">
              <span className="flex items-center gap-2 text-xs text-slate-500"><span className="w-2.5 h-2.5 rounded-sm bg-primary-500" /> Tin nhận</span>
              <span className="flex items-center gap-2 text-xs text-slate-500"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Tin gửi</span>
            </div>
          </div>

          {/* Pipeline */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Kanban className="w-4 h-4 text-primary-500" /> Pipeline khách hàng
            </h3>
            <div className="space-y-3">
              {pipelineData.map((stage, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                    <span className="text-slate-600">{stage.stage}</span>
                  </div>
                  <span className="font-semibold text-slate-700">{stage.count}</span>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 py-2 text-sm text-slate-500 hover:text-primary-500 hover:bg-slate-50 rounded-lg transition cursor-pointer flex items-center justify-center gap-1">
              Xem Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-[1fr_320px] gap-4">
          {/* Unreplied */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex gap-2 mb-4 border-b border-slate-100 pb-3">
              <button onClick={() => setUnrepliedTab('unreplied')}
                className={`px-4 py-1.5 rounded-full text-sm font-medium flex items-center cursor-pointer transition ${unrepliedTab === 'unreplied' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                <Clock className="w-3.5 h-3.5 mr-1.5" /> Chưa trả lời
                <span className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white/25 text-[10px] font-bold flex items-center justify-center">18</span>
              </button>
              <button onClick={() => setUnrepliedTab('new')}
                className={`px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition ${unrepliedTab === 'new' ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                Khách mới hôm nay · 0
              </button>
            </div>
            <div className="space-y-0.5 max-h-[320px] overflow-y-auto">
              {unrepliedCustomers.map((c, idx) => (
                <div key={idx} className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-slate-50 transition">
                  <div className={`w-9 h-9 rounded-full ${c.color} flex items-center justify-center text-white text-sm font-semibold shrink-0`}>
                    {c.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-700">{c.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-[10px] font-semibold">{c.duration}</span>
                    </div>
                    <span className="text-xs text-slate-400 flex items-center gap-1"><Users className="w-3 h-3" /> {c.channel} · {c.time}</span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="px-3 py-1.5 rounded-md bg-primary-500 text-white text-xs font-medium hover:bg-primary-600 transition cursor-pointer flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" /> Chat
                    </button>
                    <button className="px-3 py-1.5 rounded-md border border-slate-200 text-slate-500 text-xs font-medium hover:bg-slate-50 hover:border-primary-300 hover:text-primary-500 transition cursor-pointer">
                      Hồ sơ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Automation */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary-500" /> Tự động hóa đang chạy
            </h3>
            <div className="space-y-0.5">
              {automationItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-b-0">
                  <item.Icon className={`w-5 h-5 ${item.color} shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-sm text-slate-700 block">{item.name}</span>
                    <span className="text-xs text-slate-400">{item.desc}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'Tắt' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div className="pt-4 border-t border-slate-200">
          <span className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary-500" /> Truy cập nhanh
          </span>
          <div className="flex gap-3 flex-wrap mt-3">
            {quickAccessItems.map((item, idx) => (
              <button key={idx} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 hover:border-primary-300 hover:text-primary-500 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer">
                <item.Icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

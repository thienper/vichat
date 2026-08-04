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
  { value: '3', label: 'Tài khoản / Kênh', sub: '1 Zalo · 1 Facebook · 1 Telegram', Icon: Pencil, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
  { value: '21', label: 'Khách hàng', Icon: Users, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  { value: '22', label: 'Hội thoại', Icon: MessageSquare, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-950/40' },
  { value: '0', label: 'Tin nhắn hôm nay', Icon: Mail, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
  { value: '14', label: 'Tin chưa đọc', Icon: BellRing, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  { value: '0', label: 'KH chat mới', sub: '0 đã kết bạn', Icon: UserPlus, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/40' },
  { value: '18', label: 'Khách chưa trả lời', sub: 'quá 30 phút', Icon: Clock, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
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
  { stage: 'Đã liên hệ', count: 1, color: 'bg-violet-500' },
  { stage: 'Quan tâm', count: 2, color: 'bg-amber-500' },
  { stage: 'Đã báo giá', count: 1, color: 'bg-purple-500' },
  { stage: 'Đã chốt', count: 1, color: 'bg-emerald-500' },
  { stage: 'Mất', count: 0, color: 'bg-rose-500' },
];

const unrepliedCustomers = [
  { name: 'Nguyễn Thành', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '06:59 04/07', avatar: 'N', color: 'bg-emerald-600' },
  { name: 'Thanh Dinh', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '10:02 04/07', avatar: 'T', color: 'bg-violet-600' },
  { name: 'Nguyễn Thành', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:14 04/07', avatar: 'N', color: 'bg-rose-600' },
  { name: 'Ngọc Hân', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:27 04/07', avatar: 'N', color: 'bg-amber-600' },
  { name: 'huxiong', channel: 'Chí Thiện', duration: '≥ 27 ngày', time: '22:21 06/07', avatar: 'H', color: 'bg-sky-600' },
  { name: 'Tro Ly Hang Moon', channel: 'Chí Thiện', duration: '≥ 25 ngày', time: '09:10 09/07', avatar: 'T', color: 'bg-purple-600' },
];

const automationItems = [
  { name: 'AI tự động trả lời', desc: 'Khi switch đang TẮT toàn hệ thống', status: 'Tắt', Icon: Bot, color: 'text-violet-600 dark:text-violet-400' },
  { name: 'Gửi tin hàng loạt', desc: 'Chưa có chiến dịch đang chạy', status: 'Tắt', Icon: Send, color: 'text-rose-600 dark:text-rose-400' },
  { name: 'Nhắc tự động (Follow-up)', desc: 'Chưa tạo quy tắc nhắc', status: 'Tắt', Icon: RefreshCw, color: 'text-amber-600 dark:text-amber-400' },
  { name: 'Chúc mừng sinh nhật KH', desc: 'Đang tắt', status: 'Tắt', Icon: Cake, color: 'text-pink-600 dark:text-pink-400' },
  { name: 'Bài đăng đã lên lịch', desc: 'Không có bài đăng chờ', status: '—', Icon: CalendarClock, color: 'text-sky-600 dark:text-sky-400' },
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
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 dark:from-slate-900 dark:via-purple-950/60 dark:to-slate-900 border border-violet-500/20 dark:border-slate-800 rounded-2xl p-6 text-white shadow-lg shadow-violet-500/10 dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              {greeting}, Chủ shop PRO 👋
            </h2>
            <p className="text-xs text-violet-100 dark:text-slate-300 font-medium">
              {dateStr} · Hôm nay có 18 việc cần chú ý xử lý
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 dark:bg-slate-800/80 backdrop-blur-md text-emerald-300 dark:text-emerald-400 text-xs font-bold border border-white/20 dark:border-slate-700">
              <Wifi className="w-3.5 h-3.5" /> 3 / 3 kết nối
            </span>
            <button
              onClick={() => window.location.href = '/dashboard/inbox'}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-violet-700 dark:bg-violet-600 dark:hover:bg-violet-700 dark:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-md shadow-black/10"
            >
              <Inbox className="w-4 h-4" /> Mở Hộp thư
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {kpiData.map((kpi, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{kpi.value}</span>
                <div className={`w-9 h-9 rounded-xl ${kpi.bg} ${kpi.color} flex items-center justify-center`}>
                  <kpi.Icon className="w-4.5 h-4.5" />
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block truncate">{kpi.label}</span>
              {kpi.sub && <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 block truncate">{kpi.sub}</span>}
            </div>
          ))}
        </div>

        {/* Alert Banner */}
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-4 flex items-center gap-4 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider shrink-0">Cần xử lý</span>
          <div className="flex items-center gap-4 flex-1 ml-2 pl-4 border-l border-rose-200 dark:border-rose-900/50">
            <span className="text-3xl font-black text-rose-600 dark:text-rose-400">{18}</span>
            <div>
              <strong className="text-sm font-bold text-slate-800 dark:text-slate-200 block">Hội thoại chưa trả lời quá 30 phút</strong>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium m-0">Bấm để chuyển tới Hộp thư trả lời khách hàng ngay</p>
            </div>
          </div>
        </div>

        {/* Main Section: Chart & Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* Chart */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" /> Thống kê tin nhắn 7 ngày qua
            </h3>
            <div className="flex gap-2 h-[220px] mb-2">
              <div className="flex flex-col justify-between text-[10px] text-slate-400 font-bold pr-2 min-w-[30px] text-right">
                {[600, 500, 400, 300, 200, 100, 0].map(v => <span key={v}>{v}</span>)}
              </div>
              <div className="flex-1 flex flex-col">
                <svg viewBox="0 0 700 280" className="w-full flex-1">
                  {[0, 40, 80, 120, 160, 200, 240].map(y => (
                    <line key={y} x1="0" y1={y} x2="700" y2={y} stroke="#F1F5F9" className="dark:stroke-slate-800" strokeWidth="1.5" strokeDasharray="4,4" />
                  ))}
                  <polyline fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.inbound / maxChart) * 240}`).join(' ')} />
                  <polyline fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.outbound / maxChart) * 240}`).join(' ')} />
                  {chartData.map((d, i) => <circle key={`i${i}`} cx={i * 100 + 50} cy={260 - (d.inbound / maxChart) * 240} r="4" fill="#7C3AED" />)}
                  {chartData.map((d, i) => <circle key={`o${i}`} cx={i * 100 + 50} cy={260 - (d.outbound / maxChart) * 240} r="4" fill="#059669" />)}
                </svg>
                <div className="flex justify-around text-[10px] text-slate-500 dark:text-slate-400 font-bold pt-2">
                  {chartData.map((d, i) => <span key={i}>{d.date}</span>)}
                </div>
              </div>
            </div>
            <div className="flex justify-center gap-6 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="w-3 h-3 rounded-full bg-violet-600" /> Tin nhận (Inbound)</span>
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="w-3 h-3 rounded-full bg-emerald-600" /> Tin gửi (Outbound)</span>
            </div>
          </div>

          {/* Pipeline */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Kanban className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" /> Pipeline khách hàng
            </h3>
            <div className="space-y-2.5">
              {pipelineData.map((stage, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">{stage.stage}</span>
                  </div>
                  <span className="font-extrabold text-violet-700 dark:text-violet-400 text-sm">{stage.count}</span>
                </div>
              ))}
            </div>
            <button className="w-full mt-2 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-slate-700 hover:text-violet-700 dark:hover:text-violet-300 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5">
              <span>Xem Pipeline Chi Tiết</span> <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Grid: Unreplied & Automation */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* Unreplied List */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setUnrepliedTab('unreplied')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all ${
                  unrepliedTab === 'unreplied'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Clock className="w-4 h-4" /> Chưa trả lời
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">18</span>
              </button>
              <button
                onClick={() => setUnrepliedTab('new')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                  unrepliedTab === 'new'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Khách mới hôm nay · 0
              </button>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {unrepliedCustomers.map((c, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 hover:border-violet-200 dark:hover:border-violet-700 transition">
                  <div className={`w-9 h-9 rounded-full ${c.color} flex items-center justify-center text-white text-xs font-black shrink-0`}>
                    {c.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200">{c.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 text-[10px] font-bold">{c.duration}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Users className="w-3 h-3 text-violet-600 dark:text-violet-400" /> {c.channel} · {c.time}</span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Automation list */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Zap className="w-4.5 h-4.5 text-amber-500" /> Tự động hóa đang chạy
            </h3>
            <div className="space-y-2">
              {automationItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                  <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <item.Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 block truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block truncate">{item.desc}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${item.status === 'Tắt' ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400" /> Truy cập nhanh công cụ
          </span>
          <div className="flex gap-2.5 flex-wrap">
            {quickAccessItems.map((item, idx) => (
              <button
                key={idx}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-violet-400 dark:hover:border-violet-600 hover:text-violet-700 dark:hover:text-violet-400 hover:shadow-xs transition-all cursor-pointer"
              >
                <item.Icon className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

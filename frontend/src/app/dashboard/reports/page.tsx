'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  MessageSquare, Send, Phone, DollarSign, BarChart3, Clock, Zap,
  Search, Crown, Users, Kanban, Store,
} from 'lucide-react';

const kpiCards = [
  { value: '11,993', label: 'Tin khách gửi đến', Icon: MessageSquare, color: 'text-emerald-500' },
  { value: '4', label: 'Tin đã gửi (có AI)', Icon: Send, color: 'text-primary-500' },
  { value: '0', label: 'Đã gọi lại', Icon: Phone, color: 'text-amber-500' },
  { value: '0', label: 'Doanh thu (đồng)', Icon: DollarSign, color: 'text-emerald-500' },
  { value: '0%', label: 'Tỷ lệ chốt (đơn)', Icon: BarChart3, color: 'text-violet-500' },
  { value: '18', label: 'KH chưa phản hồi', Icon: Clock, color: 'text-red-500' },
  { value: '< 1 phút', label: 'Tổ phản hồi (T.B người)', Icon: Zap, color: 'text-orange-500' },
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
  { label: '> 24 giờ (quá hạn)', value: 18, percent: 100, color: 'bg-red-500' },
];

const responseSpeedData = [
  { label: 'Nhanh (< 3 phút)', value: 1, percent: 100, color: 'bg-emerald-500' },
  { label: 'Vừa (3-10 phút)', value: 0, percent: 0, color: 'bg-amber-500' },
  { label: 'Chậm (> 10 phút)', value: 0, percent: 0, color: 'bg-red-500' },
];

const pipelineDistribution = [
  { label: 'Mới', value: 16, percent: 76, color: 'bg-blue-500' },
  { label: 'Đã liên hệ', value: 1, percent: 5, color: 'bg-violet-500' },
  { label: 'Quan tâm', value: 2, percent: 10, color: 'bg-amber-500' },
  { label: 'Đã báo giá', value: 1, percent: 5, color: 'bg-orange-500' },
  { label: 'Đã chốt', value: 1, percent: 5, color: 'bg-emerald-500' },
  { label: 'Mất', value: 0, percent: 0, color: 'bg-red-500' },
];

function BarChart({ data }: { data: { label: string; value: number; percent: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, idx) => (
        <div key={idx} className="flex items-center gap-3">
          <span className="min-w-[140px] text-sm text-slate-600 flex items-center gap-2 shrink-0">
            <span className={`w-2 h-2 rounded-full ${item.color}`} />
            {item.label}
          </span>
          <div className="flex-1 h-6 bg-slate-100 rounded overflow-hidden">
            <div className={`h-full rounded ${item.color} transition-all duration-700`} style={{ width: `${Math.max(item.percent, 1)}%` }} />
          </div>
          <span className="min-w-[80px] text-right text-sm text-slate-500 font-medium shrink-0">{item.value} · {item.percent}%</span>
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
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-50 text-primary-500 text-sm font-medium">
              <Store className="w-3.5 h-3.5" /> Cửa hàng Test PRO
            </span>
            <span className="text-sm text-slate-400">Dữ liệu chỉ trong phạm vi doanh nghiệp này</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Từ</span>
              <input type="date" defaultValue="2026-07-05" className="px-2 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400" />
              <span className="text-sm text-slate-500">Đến</span>
              <input type="date" defaultValue="2026-08-03" className="px-2 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400" />
              <button className="px-3 py-1.5 rounded-lg bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition cursor-pointer flex items-center gap-1">
                <Search className="w-3.5 h-3.5" /> Lọc
              </button>
            </div>
            <div className="flex border border-slate-200 rounded-lg overflow-hidden">
              {['7', '30', '90'].map(d => (
                <button key={d} onClick={() => setDateRange(d)}
                  className={`px-3.5 py-1.5 text-sm font-medium cursor-pointer border-r border-slate-200 last:border-r-0 transition ${
                    dateRange === d ? 'bg-primary-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}>
                  {d} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-7 gap-3">
          {kpiCards.map((kpi, idx) => (
            <div key={idx} className="bg-white rounded-xl p-4 border border-slate-200 hover:shadow-md transition-shadow space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-slate-800">{kpi.value}</span>
                <kpi.Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <span className="text-xs text-slate-500 block">{kpi.label}</span>
            </div>
          ))}
        </div>

        {/* Staff Performance */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary-500" /> Hiệu suất theo nhân viên
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['Nhân viên', 'Tin gửi tay', 'Tổ phản hồi', 'Đơn tạo', 'Doanh thu', 'KH giao', 'KH chốt', 'Tỷ lệ chốt'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staffPerformance.map((s, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-primary-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {s.crown && <Crown className="w-4 h-4 text-amber-500" />}
                        <div className={`w-7 h-7 rounded-full ${s.color} flex items-center justify-center text-white text-xs font-bold`}>{s.avatar}</div>
                        <span className="font-medium text-sm">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{s.sentManual}</td>
                    <td className="px-4 py-3 text-sm">{s.responseTime}</td>
                    <td className="px-4 py-3 text-sm">{s.orders}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-primary-500">{s.revenue}</td>
                    <td className="px-4 py-3 text-sm">{s.assigned}</td>
                    <td className="px-4 py-3 text-sm">{s.closed}</td>
                    <td className="px-4 py-3 text-sm">{s.closeRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Channel Feedback */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary-500" /> Phản hồi theo tài khoản kênh
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['Tài khoản', 'Tin gửi tay', 'KH chưa phản hồi', 'Tổ phản hồi', 'Lượt chăm'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {channelFeedback.map((ch, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-primary-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-7 h-7 rounded-full ${ch.color} flex items-center justify-center text-white text-xs font-bold`}>{ch.avatar}</div>
                        <span className="font-medium text-sm">{ch.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{ch.sentManual}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-red-500">{ch.unreplied}</td>
                    <td className="px-4 py-3 text-sm">{ch.responseTime}</td>
                    <td className="px-4 py-3 text-sm">{ch.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-500" /> Khách chưa được phản hồi
              <span className="text-slate-400 font-normal">· 18 hội thoại đang chờ</span>
            </h3>
            <BarChart data={unrepliedData} />
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary-500" /> Tốc độ phản hồi
              <span className="text-slate-400 font-normal">· 1 lượt · trung vị: &lt; 1 phút</span>
            </h3>
            <BarChart data={responseSpeedData} />
          </div>
        </div>

        {/* Pipeline Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Kanban className="w-4 h-4 text-primary-500" /> Phân bổ pipeline khách hàng
            <span className="text-slate-400 font-normal">· Tổng 21 KH</span>
          </h3>
          <BarChart data={pipelineDistribution} />
        </div>

        {/* Footnotes */}
        <div className="pt-4 border-t border-slate-200 space-y-0.5">
          <p className="text-[11px] text-slate-400">* &quot;Tin gửi tay&quot; chỉ tính tin nhắn viên gửi trực tiếp. &quot;Tin đã gửi (có AI)&quot; là tổng thực tế từ thống kê.</p>
          <p className="text-[11px] text-slate-400">* &quot;KH giao / chốt&quot; tính theo trạng thái hiện tại. Doanh thu / đơn tính theo ngày tạo đơn, loại trừ đơn huỷ.</p>
          <p className="text-[11px] text-slate-400">* &quot;Tổ phản hồi&quot; = trung vị thời gian từ tin khách gửi đến tin nhân viên trả lời. Phân tốc độ: Nhanh &lt; 3 phút · Vừa 3-10 phút · Chậm &gt; 10 phút.</p>
        </div>
      </div>
    </>
  );
}
